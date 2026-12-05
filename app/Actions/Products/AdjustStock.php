<?php

namespace App\Actions\Products;

use App\Enums\StockMovementType;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\ActivityLogService;
use App\Services\StockService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Goods received (+), a stock count or damaged goods (-). Applied as a difference
 * to the locked row, so a sale happening at the same moment is never lost.
 */
class AdjustStock
{
    public function handle(Product $product, int $quantity, string $note): StockMovement
    {
        return DB::transaction(function () use ($product, $quantity, $note) {
            $product->lockRow();

            if (! $product->tracksStock()) {
                throw ValidationException::withMessages([
                    'quantity' => "Stok {$product->name} tidak dihitung. Aktifkan dulu di form produk.",
                ]);
            }

            $before = $product->stock;
            $movement = StockService::move($product, $quantity, StockMovementType::Penyesuaian, note: $note);

            ActivityLogService::log(
                'product.stock_adjusted',
                $product,
                ['stock' => $before],
                ['stock' => $product->stock],
                sprintf('Menyesuaikan stok %s %+d (%s)', $product->name, $quantity, $note),
            );

            return $movement;
        });
    }
}
