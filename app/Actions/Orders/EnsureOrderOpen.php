<?php

namespace App\Actions\Orders;

use App\Models\Order;
use Illuminate\Validation\ValidationException;

/**
 * Locks the order row and checks it is still "baru", so two cashiers clicking at
 * once (or a cashier and the expiry job) can't both complete or cancel it, and
 * stock is never returned twice. Call inside a transaction.
 */
final class EnsureOrderOpen
{
    public static function lock(Order $order): Order
    {
        $order->lockRow();

        if (! $order->isOpen()) {
            throw ValidationException::withMessages([
                'status' => "Pesanan {$order->number} sudah ".mb_strtolower($order->status->label()).'.',
            ]);
        }

        return $order;
    }
}
