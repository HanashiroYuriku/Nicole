<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Product;
use App\Models\User;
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

    public function test_an_admin_creates_a_product_with_an_image(): void
    {
        Storage::fake('public');

        $this->actingAs($this->admin)
            ->post('/products', [
                'sku' => ' mnm-010 ',
                'name' => 'Es Kopi Seleniasync',
                'category' => 'minuman',
                'price' => '18000',
                'stock' => '',
                'image' => UploadedFile::fake()->image('kopi.jpg', 400, 300),
            ])
            ->assertRedirect('/products');

        $product = Product::sole();
        $this->assertSame('MNM-010', $product->sku);
        $this->assertNull($product->stock, 'an empty stock means not tracked');
        $this->assertTrue($product->is_active);
        Storage::disk('public')->assertExists($product->image_path);
        $this->assertSame('product.created', ActivityLog::sole()->action);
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

        $payload = ['sku' => 'MKN-001', 'name' => 'Nasi Goreng', 'category' => 'makanan', 'price' => 20000, 'stock' => 12];

        // Multipart update: POST + _method=PUT, as the form sends it.
        $this->actingAs($this->admin)
            ->post("/products/{$product->id}", [...$payload, '_method' => 'put', 'image' => UploadedFile::fake()->image('baru.png')])
            ->assertRedirect('/products');

        $product->refresh();
        Storage::disk('public')->assertMissing($old);
        Storage::disk('public')->assertExists($product->image_path);
        $this->assertSame(12, $product->stock);

        $this->actingAs($this->admin)
            ->put("/products/{$product->id}", [...$payload, 'remove_image' => true])
            ->assertRedirect('/products');

        $this->assertNull($product->fresh()->image_path);
        $this->assertSame([], Storage::disk('public')->allFiles('products'));
    }

    public function test_hiding_a_product_removes_it_from_the_kiosk(): void
    {
        $product = Product::factory()->create(['name' => 'Pisang Goreng']);

        $this->actingAs($this->admin)
            ->patch("/products/{$product->id}/toggle-active")
            ->assertRedirect();

        $this->assertFalse($product->fresh()->is_active);
        $this->get('/kiosk')->assertInertia(fn (Assert $page) => $page->has('products', 0));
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
