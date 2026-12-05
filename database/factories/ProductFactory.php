<?php

namespace Database\Factories;

use App\Enums\ProductCategory;
use App\Enums\StockMovementType;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Product> */
class ProductFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'sku' => strtoupper(fake()->unique()->bothify('PRD-####')),
            'name' => ucfirst(fake()->words(2, true)),
            'category' => ProductCategory::Makanan,
            'price' => fake()->numberBetween(1, 50) * 1000,
            'stock' => 50,
            'is_active' => true,
        ];
    }

    /** Records the opening stock in the ledger, so `stock:check` holds for factory data too. */
    public function configure(): static
    {
        return $this->afterCreating(function (Product $product) {
            if ($product->stock > 0) {
                StockMovement::create([
                    'product_id' => $product->id,
                    'type' => StockMovementType::Awal,
                    'quantity' => $product->stock,
                    'stock_after' => $product->stock,
                ]);
            }
        });
    }

    public function inactive(): static
    {
        return $this->state(['is_active' => false]);
    }

    /** A service: stock not tracked. */
    public function untracked(): static
    {
        return $this->state(['category' => ProductCategory::Jasa, 'stock' => null]);
    }
}
