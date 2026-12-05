<?php

namespace App\Actions\Orders;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Support\Facades\DB;

/** The customer didn't pay or changed their mind: the stock goes back. */
class CancelOrder
{
    public function handle(Order $order, User $cashier): Order
    {
        return DB::transaction(function () use ($order, $cashier) {
            $order = EnsureOrderOpen::lock($order);

            $order->update([
                'status' => OrderStatus::Batal,
                'handled_by' => $cashier->id,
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
                ->each(fn (Product $product) => $product->increment('stock', $quantities[$product->id]));

            ActivityLogService::log(
                'order.cancelled',
                $order,
                ['status' => OrderStatus::Baru],
                ['status' => OrderStatus::Batal],
                "Membatalkan pesanan {$order->number}",
            );

            return $order;
        });
    }
}
