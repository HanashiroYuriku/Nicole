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

class CreateProduct
{
    public const IMAGE_DIR = 'products';

    /**
     * @param  array{sku: string, name: string, category: string, price: int, track_stock: bool, stock?: int|null, image?: UploadedFile|null}  $data
     */
    public function handle(array $data): Product
    {
        $image = $data['image'] ?? null;
        $path = $image ? ImageResizer::store($image, self::IMAGE_DIR) : null;

        try {
            return DB::transaction(function () use ($data, $path) {
                $product = Product::create([
                    'sku' => $data['sku'],
                    'name' => $data['name'],
                    'category' => $data['category'],
                    'price' => $data['price'],
                    // The opening stock goes through the ledger like every other change.
                    'stock' => $data['track_stock'] ? 0 : null,
                    'image_path' => $path,
                ]);

                $opening = (int) ($data['stock'] ?? 0);
                if ($data['track_stock'] && $opening > 0) {
                    StockService::move($product, $opening, StockMovementType::Awal);
                }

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
