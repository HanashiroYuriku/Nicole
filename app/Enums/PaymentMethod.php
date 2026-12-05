<?php

namespace App\Enums;

use App\Enums\Concerns\HasLabels;

/** How the customer will pay at the cashier. Keep lib/orders.ts in step. */
enum PaymentMethod: string
{
    use HasLabels;

    case Tunai = 'tunai';
    case Qris = 'qris';
    case Kartu = 'kartu';

    public function label(): string
    {
        return match ($this) {
            self::Tunai => 'Tunai',
            self::Qris => 'QRIS',
            self::Kartu => 'Kartu',
        };
    }
}
