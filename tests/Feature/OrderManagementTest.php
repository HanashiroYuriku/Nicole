<?php

namespace Tests\Feature;

use App\Actions\Orders\PlaceOrder;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\StockMovementType;
use App\Models\ActivityLog;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OrderManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $kasir;

    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        $this->kasir = User::factory()->create(['name' => 'Riku', 'username' => 'riku']);
        $this->product = Product::factory()->create(['name' => 'Kopi', 'price' => 10000, 'stock' => 10]);
    }

    private function placeOrder(int $quantity = 2): Order
    {
        return app(PlaceOrder::class)->handle(
            [['product_id' => $this->product->id, 'quantity' => $quantity]],
            PaymentMethod::Tunai,
        );
    }

    public function test_guests_cannot_see_orders(): void
    {
        $this->get('/orders')->assertRedirect('/login');
    }

    public function test_cashiers_see_the_queue_with_items(): void
    {
        $this->placeOrder();

        $this->actingAs($this->kasir)
            ->get('/orders?status=baru')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('orders/index')
                ->where('openCount', 1)
                ->has('orders.data', 1)
                ->where('orders.data.0.items.0.name', 'Kopi')
                ->where('filters', ['status' => 'baru']));
    }

    public function test_completing_a_cash_order_records_payment_and_change(): void
    {
        $order = $this->placeOrder(); // 2 x 10.000, tunai

        $this->actingAs($this->kasir)
            ->patch("/orders/{$order->id}/complete", ['paid_amount' => 15000])
            ->assertSessionHasErrors(['paid_amount' => 'Uang diterima kurang dari total pesanan.']);
        $this->actingAs($this->kasir)
            ->patch("/orders/{$order->id}/complete")
            ->assertSessionHasErrors('paid_amount');

        $this->actingAs($this->kasir)
            ->patch("/orders/{$order->id}/complete", ['paid_amount' => 50000])
            ->assertRedirect()
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success', "Pesanan {$order->number} selesai. Kembalian Rp 30.000.");

        $order->refresh();
        $this->assertSame(OrderStatus::Selesai, $order->status);
        $this->assertSame([50000, 30000], [$order->paid_amount, $order->change_amount]);
        $this->assertSame($this->kasir->id, $order->handled_by);
        $this->assertSame(8, $this->product->fresh()->stock, 'completing keeps the stock taken');
        $this->assertSame('order.completed', ActivityLog::sole()->action);
    }

    public function test_non_cash_orders_are_paid_exactly(): void
    {
        $order = app(PlaceOrder::class)->handle(
            [['product_id' => $this->product->id, 'quantity' => 1]],
            PaymentMethod::Qris,
        );

        $this->actingAs($this->kasir)
            ->patch("/orders/{$order->id}/complete", ['paid_amount' => 999999])
            ->assertSessionHasNoErrors();

        $this->assertSame([10000, 0], [$order->fresh()->paid_amount, $order->fresh()->change_amount]);
    }

    public function test_cancelling_returns_the_stock_once(): void
    {
        $order = $this->placeOrder(3);
        $this->assertSame(7, $this->product->fresh()->stock);

        $this->actingAs($this->kasir)->patch("/orders/{$order->id}/cancel")->assertSessionHasNoErrors();
        $this->assertSame(10, $this->product->fresh()->stock);

        // A second click (or a second cashier) is refused and returns nothing more.
        $this->actingAs($this->kasir)
            ->patch("/orders/{$order->id}/cancel")
            ->assertSessionHasErrors(['status' => "Pesanan {$order->number} sudah batal."]);
        $this->actingAs($this->kasir)
            ->patch("/orders/{$order->id}/complete", ['paid_amount' => 50000])
            ->assertSessionHasErrors('status');

        $this->assertSame(10, $this->product->fresh()->stock);
        $this->assertSame(OrderStatus::Batal, $order->fresh()->status);
        $this->assertSame(
            [StockMovementType::Awal, StockMovementType::Penjualan, StockMovementType::Batal],
            $this->product->stockMovements()->orderBy('id')->pluck('type')->all(),
        );
        $this->artisan('stock:check')->assertSuccessful();
    }

    public function test_unpaid_orders_expire_and_return_their_stock(): void
    {
        config(['starter.order_expire_minutes' => 30]);

        Carbon::setTestNow('2026-12-05 10:00:00');
        $stale = $this->placeOrder(3);
        Carbon::setTestNow('2026-12-05 10:20:00');
        $fresh = $this->placeOrder(1);

        Carbon::setTestNow('2026-12-05 10:31:00');
        $this->artisan('orders:expire')->expectsOutput('1 pesanan dibatalkan.')->assertSuccessful();

        $this->assertSame(OrderStatus::Batal, $stale->fresh()->status);
        $this->assertNull($stale->fresh()->handled_by);
        $this->assertSame(OrderStatus::Baru, $fresh->fresh()->status);
        $this->assertSame(9, $this->product->fresh()->stock);
        $this->assertSame('order.expired', ActivityLog::sole()->action);

        Carbon::setTestNow();
    }

    public function test_the_dashboard_counts_todays_completed_sales(): void
    {
        // Ordered yesterday, paid today: counts as today's sale.
        Carbon::setTestNow(now()->subDay());
        $paid = $this->placeOrder(2);
        Carbon::setTestNow();
        $this->placeOrder(1);
        $this->actingAs($this->kasir)->patch("/orders/{$paid->id}/complete", ['paid_amount' => 20000]);

        $this->actingAs($this->kasir)
            ->get('/dashboard')
            ->assertInertia(fn (Assert $page) => $page
                ->where('today.sales_total', 20000)
                ->where('today.sales_count', 1)
                ->where('today.open_count', 1));
    }

    public function test_staff_open_the_receipt_and_export_without_a_signature(): void
    {
        $order = $this->placeOrder();

        $this->actingAs($this->kasir)
            ->get("/orders/{$order->id}/receipt")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('kiosk/receipt'));

        $this->actingAs($this->kasir)->get('/orders/export/xlsx')->assertOk()->assertDownload();
    }
}
