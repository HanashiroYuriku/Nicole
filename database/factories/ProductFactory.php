<?php

namespace Database\Factories;

use App\Enums\ProductCategory;
use App\Models\Product;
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
