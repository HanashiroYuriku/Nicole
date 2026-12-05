<?php

namespace App\Enums;

use App\Enums\Concerns\HasLabels;

/**
 * Roles, stored as strings in users.role. Keep resources/js/lib/roles.ts and the
 * UserRole type in resources/js/types/index.d.ts in step when adding one.
 */
enum UserRole: string
{
    use HasLabels;

    case Admin = 'admin';
    case Kasir = 'kasir';
    /** A kiosk device: signs in once, then sees only the kiosk screen. */
    case Kiosk = 'kiosk';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Admin',
            self::Kasir => 'Kasir',
            self::Kiosk => 'Kiosk',
        };
    }

    /** Where this role lands after signing in, or when it opens a page it may not use. */
    public function homeRoute(): string
    {
        return $this === self::Kiosk ? 'kiosk.index' : 'dashboard';
    }
}
