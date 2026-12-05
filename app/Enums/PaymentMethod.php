<?php

namespace App\Enums;

/** How the customer will pay at the cashier. Keep lib/orders.ts in step. */
enum PaymentMethod: string
{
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

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /** @return array<string, string> value => label */
    public static function labels(): array
    {
        return array_combine(self::values(), array_map(fn (self $case) => $case->label(), self::cases()));
    }
}
