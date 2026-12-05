<?php

namespace App\Actions\Products;

use App\Models\Product;
use App\Services\ActivityLogService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

class UpdateProduct
{
    private const LOGGED = ['sku', 'name', 'category', 'price', 'stock', 'image_path'];

    /**
     * A new image replaces the old one; `remove_image` drops it. The old file is
     * deleted only after the row is saved, so a failed save keeps a working image.
     *
     * @param  array{sku: string, name: string, category: string, price: int, stock: int|null, image?: UploadedFile|null, remove_image?: bool}  $data
     */
    public function handle(Product $product, array $data): Product
    {
        $image = $data['image'] ?? null;
        $newPath = $image?->store(CreateProduct::IMAGE_DIR, 'public') ?: null;
        $oldPath = $product->image_path;

        $imagePath = match (true) {
            $newPath !== null => $newPath,
            (bool) ($data['remove_image'] ?? false) => null,
            default => $oldPath,
        };

        try {
            DB::transaction(function () use ($product, $data, $imagePath) {
                $old = $product->only(self::LOGGED);

                $product->update([
                    'sku' => $data['sku'],
                    'name' => $data['name'],
                    'category' => $data['category'],
                    'price' => $data['price'],
                    'stock' => $data['stock'],
                    'image_path' => $imagePath,
                ]);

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
}
