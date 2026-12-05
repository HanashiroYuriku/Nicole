<?php

namespace App\Services;

use App\Enums\StockMovementType;
use App\Models\Order;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use LogicException;

/**
 * The only way stock changes. Each change writes a ledger row (stock_movements) and
 * the new balance on products.stock in the caller's transaction, so the two never
 * drift apart and reading stock stays a plain column read.
 *
 * The caller must lock the product row first ($product->lockRow() or a
 * lockForUpdate() query) inside DB::transaction().
 */
final class StockService
{
    public static function move(
        Product $product,
        int $quantity,
        StockMovementType $type,
        ?Order $order = null,
        ?string $note = null,
    ): StockMovement {
        if (! $product->tracksStock()) {
            throw new LogicException("Product {$product->id} does not track stock.");
        }

        $after = $product->stock + $quantity;

        if ($after < 0) {
            throw ValidationException::withMessages([
                'quantity' => "Stok {$product->name} tinggal {$product->stock}, tidak bisa dikurangi ".abs($quantity).'.',
            ]);
        }

        // Without touching updated_at: a sale is not an edit of the product.
        Product::query()->whereKey($product->id)->toBase()->update(['stock' => $after]);
        $product->setAttribute('stock', $after)->syncOriginalAttribute('stock');

        return StockMovement::create([
            'product_id' => $product->id,
            'type' => $type,
            'quantity' => $quantity,
            'stock_after' => $after,
            'order_id' => $order?->id,
            'user_id' => Auth::id(),
            'note' => $note,
        ]);
    }

    /**
     * Products whose balance differs from the sum of their ledger, for `stock:check`.
     * Empty when everything is consistent.
     *
     * @return list<array{id: int, sku: string, stock: int, ledger: int}>
     */
    public static function mismatches(): array
    {
        $sums = StockMovement::query()
            ->selectRaw('product_id, SUM(quantity) as total')
            ->groupBy('product_id')
            ->pluck('total', 'product_id');

        $mismatches = [];

        foreach (Product::query()->whereNotNull('stock')->get(['id', 'sku', 'stock']) as $product) {
            $ledger = (int) ($sums[$product->id] ?? 0);
            if ($ledger !== $product->stock) {
                $mismatches[] = ['id' => $product->id, 'sku' => $product->sku, 'stock' => $product->stock, 'ledger' => $ledger];
            }
        }

        return $mismatches;
    }
}
