<?php

namespace Database\Seeders;

use App\Enums\ProductCategory;
use App\Enums\StockMovementType;
use App\Models\Product;
use App\Services\StockService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Sample catalog for the Seleniasync store, so the kiosk has something to sell.
 * Only creates missing SKUs: running it again never resets real prices or stock.
 * Delete these products' rows (or skip this seeder) for a real store.
 */
class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            ['MKN-001', 'Nasi Goreng Seleniasync', ProductCategory::Makanan, 18000, 40],
            ['MKN-002', 'Mie Ayam Bakso', ProductCategory::Makanan, 15000, 30],
            ['MKN-003', 'Roti Bakar Cokelat Keju', ProductCategory::Makanan, 12000, 8],
            ['MKN-004', 'Pisang Goreng (5 pcs)', ProductCategory::Makanan, 10000, 0],
            ['MNM-001', 'Kopi Susu Gula Aren', ProductCategory::Minuman, 16000, 60],
            ['MNM-002', 'Es Teh Manis', ProductCategory::Minuman, 5000, 100],
            ['MNM-003', 'Air Mineral 600 ml', ProductCategory::Minuman, 4000, 120],
            ['MNM-004', 'Jus Jeruk', ProductCategory::Minuman, 12000, 25],
            ['MRC-001', 'Tumbler Seleniasync', ProductCategory::Merchandise, 75000, 12],
            ['MRC-002', 'Kaos Seleniasync', ProductCategory::Merchandise, 95000, 6],
            ['JSA-001', 'Fotokopi (per lembar)', ProductCategory::Jasa, 500, null],
            ['JSA-002', 'Cetak Dokumen Warna', ProductCategory::Jasa, 2000, null],
        ];

        foreach ($products as [$sku, $name, $category, $price, $stock]) {
            DB::transaction(function () use ($sku, $name, $category, $price, $stock) {
                $product = Product::firstOrCreate(
                    ['sku' => $sku],
                    ['name' => $name, 'category' => $category, 'price' => $price, 'stock' => $stock === null ? null : 0],
                );

                // Opening stock through the ledger, like CreateProduct does.
                if ($product->wasRecentlyCreated && $stock > 0) {
                    StockService::move($product, $stock, StockMovementType::Awal, note: 'Data contoh');
                }
            });
        }
    }
}
