<?php

namespace App\Actions\Orders;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The customer paid at the cashier and got their items. For cash the cashier
 * enters the amount handed over and the change is saved for the receipt; other
 * methods are paid exactly.
 */
class CompleteOrder
{
    public function handle(Order $order, User $cashier, ?int $paidAmount = null): Order
    {
        return DB::transaction(function () use ($order, $cashier, $paidAmount) {
            EnsureOrderOpen::lock($order);

            if ($order->payment_method === PaymentMethod::Tunai) {
                if ($paidAmount === null || $paidAmount < $order->total) {
                    throw ValidationException::withMessages([
                        'paid_amount' => 'Uang diterima kurang dari total pesanan.',
                    ]);
                }
            } else {
                $paidAmount = $order->total;
            }

            $order->update([
                'status' => OrderStatus::Selesai,
                'paid_amount' => $paidAmount,
                'change_amount' => $paidAmount - $order->total,
                'handled_by' => $cashier->id,
                'handled_at' => now(),
            ]);

            ActivityLogService::log(
                'order.completed',
                $order,
                ['status' => OrderStatus::Baru],
                ['status' => OrderStatus::Selesai, 'paid_amount' => $paidAmount],
                "Menyelesaikan pesanan {$order->number}",
            );

            return $order;
        });
    }
}
