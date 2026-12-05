<?php

namespace App\Actions\Products;

use App\Enums\StockMovementType;
use App\Models\Product;
use App\Services\ActivityLogService;
use App\Services\StockService;
use App\Support\ImageResizer;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Edits the product's details. The stock number itself is not editable here: a
 * form opened before a sale would overwrite it. It changes through AdjustStock;
 * this only switches tracking on (with an opening stock) or off.
 */
class UpdateProduct
{
    private const LOGGED = ['sku', 'name', 'category', 'price', 'stock', 'image_path'];

    /**
     * A new image replaces the old one; `remove_image` drops it. The old file is
     * deleted only after the row is saved, so a failed save keeps a working image.
     *
     * @param  array{sku: string, name: string, category: string, price: int, track_stock: bool, stock?: int|null, image?: UploadedFile|null, remove_image?: bool}  $data
     */
    public function handle(Product $product, array $data): Product
    {
        $image = $data['image'] ?? null;
        $newPath = $image ? ImageResizer::store($image, CreateProduct::IMAGE_DIR) : null;
        $oldPath = $product->image_path;

        $imagePath = match (true) {
            $newPath !== null => $newPath,
            (bool) ($data['remove_image'] ?? false) => null,
            default => $oldPath,
        };

        try {
            DB::transaction(function () use ($product, $data, $imagePath) {
                $product->lockRow();
                $old = $product->only(self::LOGGED);

                $product->update([
                    'sku' => $data['sku'],
                    'name' => $data['name'],
                    'category' => $data['category'],
                    'price' => $data['price'],
                    'image_path' => $imagePath,
                ]);

                $this->switchTracking($product, $data['track_stock'], (int) ($data['stock'] ?? 0));

                ActivityLogService::log(
                    'product.updated',
                    $product,
                    $old,
                    $product->only(self::LOGGED),
                    "Mengubah produk {$product->sku} {$product->name}",
                );
            });
        } catch (Throwable $e) {
            if ($newPath) {
                Storage::disk('public')->delete($newPath);
            }
            throw $e;
        }

        if ($oldPath && $oldPath !== $imagePath) {
            Storage::disk('public')->delete($oldPath);
        }

        return $product;
    }

    private function switchTracking(Product $product, bool $track, int $opening): void
    {
        if ($track && ! $product->tracksStock()) {
            $product->update(['stock' => 0]);
            if ($opening > 0) {
                StockService::move($product, $opening, StockMovementType::Awal);
            }
        } elseif (! $track && $product->tracksStock()) {
            // Close the ledger at zero, so it still sums to the balance if tracking resumes.
            if ($product->stock > 0) {
                StockService::move($product, -$product->stock, StockMovementType::Penyesuaian, note: 'Stok tidak dihitung lagi');
            }
            $product->update(['stock' => null]);
        }
    }
}
