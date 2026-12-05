<?php

namespace App\Actions\Products;

use App\Models\Product;
use App\Services\ActivityLogService;
use Illuminate\Support\Facades\DB;

/**
 * Shows or hides a product on the kiosk. Products are never deleted: past orders
 * point at them.
 */
class ToggleProductActive
{
    public function handle(Product $product): Product
    {
        return DB::transaction(function () use ($product) {
            $product->update(['is_active' => ! $product->is_active]);

            ActivityLogService::log(
                $product->is_active ? 'product.activated' : 'product.deactivated',
                $product,
                ['is_active' => ! $product->is_active],
                ['is_active' => $product->is_active],
                ($product->is_active ? 'Mengaktifkan' : 'Menonaktifkan')." produk {$product->sku} {$product->name}",
            );

            return $product;
        });
    }
}
