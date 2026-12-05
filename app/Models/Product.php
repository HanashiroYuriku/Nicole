<?php

namespace App\Models;

use App\Enums\ProductCategory;
use App\Models\Concerns\LocksRow;
use App\Support\MediaUrl;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $sku
 * @property string $name
 * @property ProductCategory $category
 * @property int $price
 * @property int|null $stock null when not tracked; change it only through App\Services\StockService
 * @property bool $is_active
 * @property string|null $image_path
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory, LocksRow;

    /** @var list<string> */
    protected $fillable = [
        'sku',
        'name',
        'category',
        'price',
        'stock',
        'is_active',
        'image_path',
    ];

    /** @var array<string, mixed> */
    protected $attributes = [
        'is_active' => true,
    ];

    protected function casts(): array
    {
        return [
            'category' => ProductCategory::class,
            'price' => 'integer',
            'stock' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /** @param Builder<Product> $query */
    public function scopeActive(Builder $query): void
    {
        $query->where('is_active', true);
    }

    /** @return HasMany<StockMovement, $this> */
    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function imageUrl(): ?string
    {
        return MediaUrl::for($this->image_path);
    }

    public function tracksStock(): bool
    {
        return $this->stock !== null;
    }
}
