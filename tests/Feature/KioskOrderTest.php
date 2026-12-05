<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KioskOrderTest extends TestCase
{
    use RefreshDatabase;

    private User $kiosk;

    protected function setUp(): void
    {
        parent::setUp();

        // Every request below comes from a signed-in kiosk device.
        $this->kiosk = User::factory()->kiosk()->create(['name' => 'Kiosk Seleniasync']);
        $this->actingAs($this->kiosk);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_the_kiosk_lists_active_products(): void
    {
        Product::factory()->create(['name' => 'Kopi']);
        Product::factory()->inactive()->create(['name' => 'Lama']);

        $this->get('/kiosk')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('kiosk/index')
                ->has('products', 1)
                ->where('products.0.name', 'Kopi'));
    }

    public function test_an_order_is_priced_on_the_server_and_takes_stock(): void
    {
        Carbon::setTestNow('2026-12-05 09:30:00');
        config(['starter.order_tax_rate' => 0.11]);

        $kopi = Product::factory()->create(['name' => 'Kopi', 'price' => 16000, 'stock' => 10]);
        $fotokopi = Product::factory()->untracked()->create(['name' => 'Fotokopi', 'price' => 500]);

        $this->from('/kiosk')
            ->post('/kiosk/orders', [
                'lines' => [
                    // A price sent by the client is ignored.
                    ['product_id' => $kopi->id, 'quantity' => 2, 'price' => 1],
                    ['product_id' => $fotokopi->id, 'quantity' => 3],
                ],
                'payment_method' => 'qris',
            ])
            ->assertRedirect('/kiosk')
            ->assertSessionHasNoErrors();

        $order = Order::with('items')->sole();
        $this->assertSame('20261205-0001', $order->number);
        $this->assertSame(OrderStatus::Baru, $order->status);
        $this->assertSame(33500, $order->subtotal);
        $this->assertSame(3685, $order->tax); // round(33500 * 0.11)
        $this->assertSame(37185, $order->total);
        $this->assertSame(5, $order->item_count);
        $this->assertSame(['Kopi', 'Fotokopi'], $order->items->pluck('name')->all());
        $this->assertSame($this->kiosk->id, $order->placed_by);
        $this->assertSame($this->kiosk->id, $kopi->stockMovements()->latest('id')->value('user_id'));

        $this->assertSame(8, $kopi->fresh()->stock);
        $this->assertNull($fotokopi->fresh()->stock);

        // The confirmation reaches the kiosk once, as Inertia flash data.
        $flash = $this->placedOrderFlash();
        $this->assertSame('20261205-0001', $flash['number'] ?? null);
        $this->assertSame(37185, $flash['total'] ?? null);
        $this->assertNull($this->placedOrderFlash(), 'shown once');
    }

    /** The `order` flash of the next Inertia visit, as the kiosk page receives it. */
    private function placedOrderFlash(): ?array
    {
        $version = (string) (new HandleInertiaRequests)->version(Request::create('/'));

        return $this->get('/kiosk', ['X-Inertia' => 'true', 'X-Inertia-Version' => $version])
            ->assertOk()
            ->json('flash.order');
    }

    public function test_order_numbers_count_up_per_day(): void
    {
        $product = Product::factory()->create(['stock' => null]);
        $order = fn () => $this->post('/kiosk/orders', [
            'lines' => [['product_id' => $product->id, 'quantity' => 1]],
            'payment_method' => 'tunai',
        ]);

        Carbon::setTestNow('2026-12-05 10:00:00');
        $order();
        $order();
        Carbon::setTestNow('2026-12-06 08:00:00');
        $order();

        $this->assertSame(
            ['20261205-0001', '20261205-0002', '20261206-0001'],
            Order::orderBy('id')->pluck('number')->all(),
        );
    }

    public function test_stock_shortage_or_a_hidden_product_rejects_the_whole_order(): void
    {
        $roti = Product::factory()->create(['name' => 'Roti', 'stock' => 1]);
        $teh = Product::factory()->inactive()->create(['name' => 'Teh', 'stock' => 10]);

        $this->from('/kiosk')
            ->post('/kiosk/orders', [
                'lines' => [
                    ['product_id' => $roti->id, 'quantity' => 2],
                    ['product_id' => $teh->id, 'quantity' => 1],
                ],
                'payment_method' => 'tunai',
            ])
            ->assertRedirect('/kiosk')
            ->assertSessionHasErrors(['lines' => 'Stok Roti tinggal 1. Teh sudah tidak dijual.']);

        $this->assertSame(0, Order::count());
        $this->assertSame(1, $roti->fresh()->stock);
    }

    public function test_invalid_carts_are_rejected(): void
    {
        $product = Product::factory()->create();

        $this->post('/kiosk/orders', ['lines' => [], 'payment_method' => 'tunai'])
            ->assertSessionHasErrors('lines');
        $this->post('/kiosk/orders', [
            'lines' => [['product_id' => $product->id, 'quantity' => 0], ['product_id' => 999, 'quantity' => 1]],
            'payment_method' => 'bitcoin',
        ])->assertSessionHasErrors(['lines.0.quantity', 'lines.1.product_id', 'payment_method']);
    }

    public function test_a_cashier_can_take_over_when_the_kiosk_device_fails(): void
    {
        $kasir = User::factory()->create(['name' => 'Riku']);
        $product = Product::factory()->create(['stock' => 5]);

        $this->actingAs($kasir)->get('/kiosk')->assertOk();
        $this->actingAs($kasir)
            ->post('/kiosk/orders', [
                'lines' => [['product_id' => $product->id, 'quantity' => 1]],
                'payment_method' => 'tunai',
            ])
            ->assertSessionHasNoErrors();

        $order = Order::sole();
        $this->assertSame($kasir->id, $order->placed_by, 'the order shows it was entered at the counter');
        $this->assertSame(4, $product->fresh()->stock);
    }

    public function test_the_receipt_link_must_be_signed(): void
    {
        $product = Product::factory()->create();
        $this->post('/kiosk/orders', [
            'lines' => [['product_id' => $product->id, 'quantity' => 1]],
            'payment_method' => 'tunai',
        ]);
        $order = Order::sole();
        $url = $this->placedOrderFlash()['receipt_url'];

        $this->get("/kiosk/orders/{$order->id}/receipt")->assertForbidden();
        $this->get($url)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('kiosk/receipt')
                ->where('order.number', $order->number)
                ->where('order.placer', 'Kiosk Seleniasync')
                ->has('order.items', 1));
    }
}
