<?php

namespace App\Enums;

/** Product groups, shown as the kiosk's category tabs. Keep lib/orders.ts in step. */
enum ProductCategory: string
{
    case Makanan = 'makanan';
    case Minuman = 'minuman';
    case Merchandise = 'merchandise';
    case Jasa = 'jasa';

    public function label(): string
    {
        return match ($this) {
            self::Makanan => 'Makanan',
            self::Minuman => 'Minuman',
            self::Merchandise => 'Merchandise',
            self::Jasa => 'Jasa',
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
