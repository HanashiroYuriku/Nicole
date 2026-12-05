<?php

namespace App\Console\Commands;

use App\Actions\Orders\CancelOrder;
use App\Enums\OrderStatus;
use App\Models\Order;
use Illuminate\Console\Command;
use Illuminate\Validation\ValidationException;

/**
 * Cancels kiosk orders nobody paid for, so they stop holding stock (and junk orders
 * from a public kiosk clean themselves up). Scheduled every minute in routes/console.php.
 */
class ExpireOrders extends Command
{
    protected $signature = 'orders:expire';

    protected $description = 'Batalkan pesanan kiosk yang tidak dibayar dalam ORDER_EXPIRE_MINUTES menit';

    public function handle(CancelOrder $cancel): int
    {
        $minutes = (int) config('starter.order_expire_minutes');

        if ($minutes <= 0) {
            return self::SUCCESS;
        }

        $expired = 0;

        Order::query()
            ->where('status', OrderStatus::Baru)
            ->where('created_at', '<', now()->subMinutes($minutes))
            ->lazyById(100)
            ->each(function (Order $order) use ($cancel, $minutes, &$expired) {
                try {
                    $cancel->handle($order, null, "Membatalkan otomatis pesanan {$order->number}: tidak dibayar dalam {$minutes} menit");
                    $expired++;
                } catch (ValidationException) {
                    // A cashier completed or cancelled it a moment ago.
                }
            });

        if ($expired > 0) {
            $this->info("{$expired} pesanan dibatalkan.");
        }

        return self::SUCCESS;
    }
}
