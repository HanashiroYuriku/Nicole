<?php

namespace App\Actions\Products;

use App\Models\Product;
use App\Services\ActivityLogService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

class CreateProduct
{
    public const IMAGE_DIR = 'products';

    /** @param array{sku: string, name: string, category: string, price: int, stock: int|null, image?: UploadedFile|null} $data */
    public function handle(array $data): Product
    {
        $image = $data['image'] ?? null;
        $path = $image?->store(self::IMAGE_DIR, 'public');

        try {
            return DB::transaction(function () use ($data, $path) {
                $product = Product::create([
                    'sku' => $data['sku'],
                    'name' => $data['name'],
                    'category' => $data['category'],
                    'price' => $data['price'],
                    'stock' => $data['stock'],
                    'image_path' => $path ?: null,
                ]);

                ActivityLogService::log(
                    'product.created',
                    $product,
                    new: $product->only(['sku', 'name', 'category', 'price', 'stock']),
                    description: "Menambah produk {$product->sku} {$product->name}",
                );

                return $product;
            });
        } catch (Throwable $e) {
            // Don't leave an orphan file behind when the row was not saved.
            if ($path) {
                Storage::disk('public')->delete($path);
            }
            throw $e;
        }
    }
}
