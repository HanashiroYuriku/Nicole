<?php

namespace Tests\Feature;

use App\Enums\StockMovementType;
use App\Models\ActivityLog;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProductManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create(['username' => 'yuriku']);
    }

    public function test_cashiers_cannot_manage_products(): void
    {
        $kasir = User::factory()->create();

        $this->actingAs($kasir)->get('/products')->assertForbidden();
        $this->actingAs($kasir)->post('/products', [])->assertForbidden();
    }

    public function test_the_list_filters_by_category_stock_and_search(): void
    {
        Product::factory()->create(['sku' => 'MNM-001', 'name' => 'Kopi Susu', 'category' => 'minuman', 'stock' => 5]);
        Product::factory()->create(['sku' => 'MNM-002', 'name' => 'Kopi Hitam', 'category' => 'minuman', 'stock' => 50]);
        Product::factory()->create(['sku' => 'MKN-001', 'name' => 'Kopi Roti', 'category' => 'makanan', 'stock' => 5]);

        $this->actingAs($this->admin)
            ->get('/products?q=kopi&category=minuman&stock=low')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/index')
                ->has('products.data', 1)
                ->where('products.data.0.sku', 'MNM-001'));
    }

    public function test_an_admin_creates_a_product_with_opening_stock_and_a_shrunk_image(): void
    {
        Storage::fake('public');

        $this->actingAs($this->admin)
            ->post('/products', [
                'sku' => ' mnm-010 ',
                'name' => 'Es Kopi Seleniasync',
                'category' => 'minuman',
                'price' => '18000',
                'track_stock' => '1',
                'stock' => '20',
                'image' => UploadedFile::fake()->image('kopi.jpg', 2000, 1000),
            ])
            ->assertRedirect('/products');

        $product = Product::sole();
        $this->assertSame('MNM-010', $product->sku);
        $this->assertSame(20, $product->stock);
        $this->assertTrue($product->is_active);

        $movement = StockMovement::sole();
        $this->assertSame(StockMovementType::Awal, $movement->type);
        $this->assertSame(20, $movement->quantity);
        $this->assertSame($this->admin->id, $movement->user_id);

        // Stored shrunk to 800 px on the longer side and re-encoded.
        Storage::disk('public')->assertExists($product->image_path);
        $this->assertStringEndsWith('.webp', $product->image_path);
        [$width, $height] = getimagesize(Storage::disk('public')->path($product->image_path));
        $this->assertSame([800, 400], [$width, $height]);
        $this->assertSame('product.created', ActivityLog::sole()->action);
    }

    public function test_a_service_without_stock_tracking(): void
    {
        $this->actingAs($this->admin)->post('/products', [
            'sku' => 'JSA-001', 'name' => 'Fotokopi', 'category' => 'jasa', 'price' => 500, 'track_stock' => '0', 'stock' => '99',
        ])->assertRedirect('/products');

        $this->assertNull(Product::sole()->stock);
        $this->assertSame(0, StockMovement::count());
    }

    public function test_validation_rejects_bad_sku_price_and_duplicates(): void
    {
        Product::factory()->create(['sku' => 'MNM-001']);

        $this->actingAs($this->admin)
            ->from('/products/create')
            ->post('/products', [
                'sku' => 'mnm-001',
                'name' => 'X',
                'category' => 'senjata',
                'price' => '-5',
            ])
            ->assertRedirect('/products/create')
            ->assertSessionHasErrors(['sku', 'name', 'category', 'price']);
    }

    public function test_updating_replaces_and_removes_the_image(): void
    {
        Storage::fake('public');
        $old = UploadedFile::fake()->image('lama.png')->store('products', 'public');
        $product = Product::factory()->create(['sku' => 'MKN-001', 'image_path' => $old]);

        $payload = ['sku' => 'MKN-001', 'name' => 'Nasi Goreng', 'category' => 'makanan', 'price' => 20000, 'track_stock' => true];

        // Multipart update: POST + _method=PUT, as the form sends it.
        $this->actingAs($this->admin)
            ->post("/products/{$product->id}", [...$payload, '_method' => 'put', 'image' => UploadedFile::fake()->image('baru.png')])
            ->assertRedirect('/products');

        $product->refresh();
        Storage::disk('public')->assertMissing($old);
        Storage::disk('public')->assertExists($product->image_path);

        $this->actingAs($this->admin)
            ->put("/products/{$product->id}", [...$payload, 'remove_image' => true])
            ->assertRedirect('/products');

        $this->assertNull($product->fresh()->image_path);
        $this->assertSame([], Storage::disk('public')->allFiles('products'));
    }

    public function test_the_edit_form_cannot_overwrite_stock(): void
    {
        $product = Product::factory()->create(['sku' => 'MKN-001', 'stock' => 10]);

        // A sale happens while the admin has the form open with "10" in it.
        $this->actingAs(User::factory()->kiosk()->create())
            ->post('/kiosk/orders', ['lines' => [['product_id' => $product->id, 'quantity' => 3]], 'payment_method' => 'tunai']);

        $this->actingAs($this->admin)->put("/products/{$product->id}", [
            'sku' => 'MKN-001', 'name' => 'Nasi Goreng', 'category' => 'makanan', 'price' => 20000,
            'track_stock' => true, 'stock' => 10,
        ])->assertRedirect('/products');

        $this->assertSame(7, $product->fresh()->stock);
    }

    public function test_stock_adjustments_are_recorded_and_cannot_go_negative(): void
    {
        $product = Product::factory()->create(['name' => 'Kopi', 'stock' => 5]);

        $this->actingAs($this->admin)
            ->post("/products/{$product->id}/stock", ['quantity' => 12, 'note' => 'Barang masuk'])
            ->assertSessionHasNoErrors();
        $this->actingAs($this->admin)
            ->post("/products/{$product->id}/stock", ['quantity' => -2, 'note' => 'Rusak'])
            ->assertSessionHasNoErrors();
        $this->actingAs($this->admin)
            ->post("/products/{$product->id}/stock", ['quantity' => -100, 'note' => 'Salah ketik'])
            ->assertSessionHasErrors(['quantity' => 'Stok Kopi tinggal 15, tidak bisa dikurangi 100.']);
        $this->actingAs($this->admin)
            ->post("/products/{$product->id}/stock", ['quantity' => 0, 'note' => ''])
            ->assertSessionHasErrors(['quantity', 'note']);

        $this->assertSame(15, $product->fresh()->stock);
        $this->assertSame([5, 12, -2], $product->stockMovements()->orderBy('id')->pluck('quantity')->all());
        $this->assertSame('product.stock_adjusted', ActivityLog::latest('id')->first()->action);

        $kasir = User::factory()->create();
        $this->actingAs($kasir)->post("/products/{$product->id}/stock", ['quantity' => 1, 'note' => 'x'])->assertForbidden();
    }

    public function test_switching_tracking_off_and_on_keeps_the_ledger_consistent(): void
    {
        $product = Product::factory()->create(['sku' => 'MKN-001', 'stock' => 8]);
        $payload = ['sku' => 'MKN-001', 'name' => 'Nasi', 'category' => 'makanan', 'price' => 1000];

        $this->actingAs($this->admin)->put("/products/{$product->id}", [...$payload, 'track_stock' => false]);
        $this->assertNull($product->fresh()->stock);

        $this->actingAs($this->admin)->put("/products/{$product->id}", [...$payload, 'track_stock' => true, 'stock' => 3]);
        $this->assertSame(3, $product->fresh()->stock);

        $this->assertSame([], StockService::mismatches());
        $this->artisan('stock:check')->assertSuccessful();

        // A change behind the ledger's back is reported.
        Product::whereKey($product->id)->update(['stock' => 99]);
        $this->artisan('stock:check')->assertFailed();
    }

    public function test_hiding_a_product_removes_it_from_the_kiosk(): void
    {
        $product = Product::factory()->create(['name' => 'Pisang Goreng']);

        $this->actingAs($this->admin)
            ->patch("/products/{$product->id}/toggle-active")
            ->assertRedirect();

        $this->assertFalse($product->fresh()->is_active);
        $this->actingAs(User::factory()->kiosk()->create())
            ->get('/kiosk')
            ->assertInertia(fn (Assert $page) => $page->has('products', 0));
    }

    public function test_the_export_downloads_an_excel_file(): void
    {
        Product::factory()->count(2)->create();

        $this->actingAs($this->admin)
            ->get('/products/export/xlsx')
            ->assertOk()
            ->assertDownload();
    }
}
