<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class UserSessions
{
    /**
     * Signs a user out everywhere: deletes their sessions (database session driver)
     * and rotates the "remember me" token so remembered browsers can't sign back in.
     * Used after a password reset and on deactivation.
     */
    public static function revoke(User $user, ?string $exceptSessionId = null): void
    {
        // Query builder update: no model events, and updated_at stays as it was.
        $token = Str::random(60);
        User::whereKey($user->getKey())->toBase()->update(['remember_token' => $token]);
        $user->setRememberToken($token);
        $user->syncOriginalAttribute('remember_token');

        if (config('session.driver') === 'database') {
            DB::connection(config('session.connection'))
                ->table(config('session.table', 'sessions'))
                ->where('user_id', $user->getKey())
                ->when($exceptSessionId, fn ($query) => $query->where('id', '!=', $exceptSessionId))
                ->delete();
        }
    }
}
