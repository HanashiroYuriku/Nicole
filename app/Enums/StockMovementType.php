<?php

namespace App\Enums;

use App\Enums\Concerns\HasLabels;

/** Why a product's stock changed (stock_movements.type). Keep lib/orders.ts in step. */
enum StockMovementType: string
{
    use HasLabels;

    /** Stock entered when tracking starts. */
    case Awal = 'awal';
    /** Taken by a kiosk order. */
    case Penjualan = 'penjualan';
    /** Returned by a cancelled order. */
    case Batal = 'batal';
    /** Manual correction: goods received, stock count, damage. */
    case Penyesuaian = 'penyesuaian';

    public function label(): string
    {
        return match ($this) {
            self::Awal => 'Stok awal',
            self::Penjualan => 'Penjualan',
            self::Batal => 'Pesanan batal',
            self::Penyesuaian => 'Penyesuaian',
        };
    }
}
