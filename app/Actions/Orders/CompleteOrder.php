<?php

namespace App\Actions\Orders;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Support\Facades\DB;

/** The customer paid at the cashier and got their items. */
class CompleteOrder
{
    public function handle(Order $order, User $cashier): Order
    {
        return DB::transaction(function () use ($order, $cashier) {
            $order = EnsureOrderOpen::lock($order);

            $order->update([
                'status' => OrderStatus::Selesai,
                'handled_by' => $cashier->id,
                'handled_at' => now(),
            ]);

            ActivityLogService::log(
                'order.completed',
                $order,
                ['status' => OrderStatus::Baru],
                ['status' => OrderStatus::Selesai],
                "Menyelesaikan pesanan {$order->number}",
            );

            return $order;
        });
    }
}
