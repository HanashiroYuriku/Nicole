<?php

namespace App\Enums;

use App\Enums\Concerns\HasLabels;

/**
 * An order's life: placed at the kiosk (Baru), then paid and handed over (Selesai) or
 * cancelled by the cashier (Batal, stock goes back). Keep lib/orders.ts in step.
 */
enum OrderStatus: string
{
    use HasLabels;

    case Baru = 'baru';
    case Selesai = 'selesai';
    case Batal = 'batal';

    public function label(): string
    {
        return match ($this) {
            self::Baru => 'Baru',
            self::Selesai => 'Selesai',
            self::Batal => 'Batal',
        };
    }
}
