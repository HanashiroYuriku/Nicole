<?php

namespace App\Actions\Orders;

use App\Models\Order;
use Illuminate\Validation\ValidationException;

/**
 * Locks the order row and checks it is still "baru", so two cashiers clicking at
 * once can't both complete (or cancel and return stock for) the same order.
 * Call inside a transaction.
 */
final class EnsureOrderOpen
{
    public static function lock(Order $order): Order
    {
        /** @var Order $fresh */
        $fresh = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

        if (! $fresh->isOpen()) {
            throw ValidationException::withMessages([
                'status' => "Pesanan {$fresh->number} sudah ".mb_strtolower($fresh->status->label()).'.',
            ]);
        }

        $order->setRawAttributes($fresh->getAttributes(), true);

        return $order;
    }
}
