<?php

namespace App\Enums;

use App\Enums\Concerns\HasLabels;

/** Product groups, shown as the kiosk's category tabs. Keep lib/orders.ts in step. */
enum ProductCategory: string
{
    use HasLabels;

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
}
