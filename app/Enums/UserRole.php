<?php

namespace App\Enums;

/**
 * Roles, stored as strings in users.role. Keep resources/js/lib/roles.ts and the
 * UserRole type in resources/js/types/index.d.ts in step when adding one.
 */
enum UserRole: string
{
    case Admin = 'admin';
    case Kasir = 'kasir';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Admin',
            self::Kasir => 'Kasir',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
