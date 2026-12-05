<?php

namespace App\Enums;

/**
 * An order's life: placed at the kiosk (Baru), then paid and handed over (Selesai) or
 * cancelled by the cashier (Batal, stock goes back). Keep lib/orders.ts in step.
 */
enum OrderStatus: string
{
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
