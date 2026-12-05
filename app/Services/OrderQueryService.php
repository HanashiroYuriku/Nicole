<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
use App\Models\OrderItem;
use App\Support\ListQuery;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/** The order list's filters, shared by the page and the exports. */
class OrderQueryService
{
    public const SORTABLE = ['number', 'status', 'total', 'item_count', 'created_at'];

    public function listQuery(Request $request): ListQuery
    {
        return ListQuery::fromRequest(
            $request,
            sortable: self::SORTABLE,
            filters: [
                'status' => OrderStatus::values(),
                'payment_method' => PaymentMethod::values(),
            ],
            defaultSort: '-created_at',
        );
    }

    /** @return Builder<Order> */
    public function query(ListQuery $list): Builder
    {
        $query = Order::query()->with('handler:id,name');

        $list->applySearch($query, ['number']);
        $list->applyDateRange($query, 'created_at');

        if ($statuses = $list->filter('status')) {
            $query->whereIn('status', $statuses);
        }
        if ($methods = $list->filter('payment_method')) {
            $query->whereIn('payment_method', $methods);
        }

        $list->applySort($query);

        return $query;
    }

    /** @return LengthAwarePaginator<int, array<string, mixed>> */
    public function paginate(ListQuery $list): LengthAwarePaginator
    {
        return $this->query($list)
            ->with('items')
            ->paginate($list->perPage)
            ->withQueryString()
            ->through(fn (Order $order) => self::row($order));
    }

    /**
     * An order with its lines: the list row, the detail dialog and the receipt.
     *
     * @return array<string, mixed>
     */
    public static function row(Order $order): array
    {
        return [
            'id' => $order->id,
            'number' => $order->number,
            'status' => $order->status->value,
            'payment_method' => $order->payment_method->value,
            'item_count' => $order->item_count,
            'subtotal' => $order->subtotal,
            'tax' => $order->tax,
            'tax_rate' => (float) $order->tax_rate,
            'total' => $order->total,
            'handler' => $order->handler?->name,
            'handled_at' => $order->handled_at?->toIso8601String(),
            'created_at' => $order->created_at->toIso8601String(),
            'items' => $order->items->map(fn (OrderItem $item) => [
                'id' => $item->id,
                'name' => $item->name,
                'price' => $item->price,
                'quantity' => $item->quantity,
                'line_total' => $item->line_total,
            ])->all(),
        ];
    }

    /**
     * Today's numbers for the dashboard. "Penjualan" counts completed orders only.
     *
     * @return array{sales_total: int, sales_count: int, open_count: int}
     */
    public function today(): array
    {
        $today = Order::query()->where('created_at', '>=', now()->startOfDay());

        return [
            'sales_total' => (int) (clone $today)->where('status', OrderStatus::Selesai)->sum('total'),
            'sales_count' => (clone $today)->where('status', OrderStatus::Selesai)->count(),
            // Open orders from earlier days still wait at the counter, so no date limit.
            'open_count' => Order::query()->where('status', OrderStatus::Baru)->count(),
        ];
    }
}
