<?php

namespace App\Services;

use App\Enums\ProductCategory;
use App\Models\Product;
use App\Models\StockMovement;
use App\Support\ListQuery;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/** The product list's filters, shared by the page and the exports. */
class ProductQueryService
{
    public const SORTABLE = ['sku', 'name', 'category', 'price', 'stock', 'is_active', 'updated_at'];

    /** Stock at or below this shows as "menipis" (low) in the list and on the kiosk. */
    public const LOW_STOCK = 10;

    public function listQuery(Request $request): ListQuery
    {
        return ListQuery::fromRequest(
            $request,
            sortable: self::SORTABLE,
            filters: [
                'category' => ProductCategory::values(),
                'status' => ['active', 'inactive'],
                'stock' => ['out', 'low', 'untracked'],
            ],
            defaultSort: 'name',
        );
    }

    /** @return Builder<Product> */
    public function query(ListQuery $list): Builder
    {
        $query = Product::query();

        $list->applySearch($query, ['sku', 'name']);
        $list->applyDateRange($query, 'updated_at');

        if ($categories = $list->filter('category')) {
            $query->whereIn('category', $categories);
        }

        $status = $list->filter('status');
        if (count($status) === 1) {
            $query->where('is_active', $status[0] === 'active');
        }

        if ($stock = $list->filter('stock')) {
            $query->where(function (Builder $query) use ($stock) {
                foreach ($stock as $level) {
                    match ($level) {
                        'out' => $query->orWhere('stock', 0),
                        'low' => $query->orWhereBetween('stock', [1, self::LOW_STOCK]),
                        'untracked' => $query->orWhereNull('stock'),
                    };
                }
            });
        }

        $list->applySort($query);

        return $query;
    }

    /** @return LengthAwarePaginator<int, array<string, mixed>> */
    public function paginate(ListQuery $list): LengthAwarePaginator
    {
        return $this->query($list)
            ->paginate($list->perPage)
            ->withQueryString()
            ->through(fn (Product $product) => self::row($product));
    }

    /** @return array<string, mixed> */
    public static function row(Product $product): array
    {
        return [
            'id' => $product->id,
            'sku' => $product->sku,
            'name' => $product->name,
            'category' => $product->category->value,
            'price' => $product->price,
            'stock' => $product->stock,
            'is_active' => $product->is_active,
            'image_url' => $product->imageUrl(),
            'updated_at' => $product->updated_at->toIso8601String(),
        ];
    }

    /**
     * The latest stock changes of a product, newest first, for its edit page.
     *
     * @return list<array<string, mixed>>
     */
    public static function movements(Product $product, int $limit = 20): array
    {
        return $product->stockMovements()
            ->with(['user:id,name', 'order:id,number'])
            ->latest('id')
            ->limit($limit)
            ->get()
            ->map(fn (StockMovement $movement) => [
                'id' => $movement->id,
                'type' => $movement->type->value,
                'quantity' => $movement->quantity,
                'stock_after' => $movement->stock_after,
                'note' => $movement->note,
                'order_number' => $movement->order?->number,
                'user' => $movement->user?->name,
                'created_at' => $movement->created_at->toIso8601String(),
            ])
            ->all();
    }

    /**
     * What the kiosk sells: active products, grouped by category order then name.
     *
     * @return list<array<string, mixed>>
     */
    public function catalog(): array
    {
        return Product::query()
            ->active()
            ->orderBy('name')
            ->get()
            ->sortBy(fn (Product $product) => array_search($product->category, ProductCategory::cases(), true))
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'category' => $product->category->value,
                'price' => $product->price,
                'stock' => $product->stock,
                'image_url' => $product->imageUrl(),
            ])
            ->values()
            ->all();
    }
}
