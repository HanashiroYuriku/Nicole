<?php

namespace App\Actions\Orders;

use App\Enums\OrderStatus;
use App\Enums\StockMovementType;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\ActivityLogService;
use App\Services\StockService;
use Illuminate\Support\Facades\DB;

/**
 * The customer didn't pay or changed their mind: the stock goes back. Without a
 * cashier it is the automatic expiry (`orders:expire`).
 */
class CancelOrder
{
    public function handle(Order $order, ?User $cashier, ?string $reason = null): Order
    {
        return DB::transaction(function () use ($order, $cashier, $reason) {
            EnsureOrderOpen::lock($order);

            $order->update([
                'status' => OrderStatus::Batal,
                'handled_by' => $cashier?->id,
                'handled_at' => now(),
            ]);

            $quantities = $order->items()->pluck('quantity', 'product_id');

            // Products that stopped tracking stock since (stock null) get nothing back.
            Product::query()
                ->whereKey($quantities->keys())
                ->whereNotNull('stock')
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->each(fn (Product $product) => StockService::move(
                    $product,
                    $quantities[$product->id],
                    StockMovementType::Batal,
                    $order,
                ));

            ActivityLogService::log(
                $cashier ? 'order.cancelled' : 'order.expired',
                $order,
                ['status' => OrderStatus::Baru],
                ['status' => OrderStatus::Batal],
                $reason ?? "Membatalkan pesanan {$order->number}",
                $cashier,
            );

            return $order;
        });
    }
}
