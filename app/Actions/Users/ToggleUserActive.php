<?php

namespace App\Actions\Users;

use App\Models\User;
use App\Services\ActivityLogService;
use App\Support\UserSessions;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Activates or deactivates an account. Users are never deleted: their history in
 * the activity log (and later, transactions) keeps pointing at them.
 */
class ToggleUserActive
{
    public function handle(User $user, User $actor): User
    {
        if ($user->is($actor)) {
            throw ValidationException::withMessages([
                'is_active' => 'Anda tidak dapat menonaktifkan akun sendiri.',
            ]);
        }

        return DB::transaction(function () use ($user) {
            $user->update(['is_active' => ! $user->is_active]);

            if (! $user->is_active) {
                UserSessions::revoke($user);
            }

            ActivityLogService::log(
                $user->is_active ? 'user.activated' : 'user.deactivated',
                $user,
                ['is_active' => ! $user->is_active],
                ['is_active' => $user->is_active],
                ($user->is_active ? 'Mengaktifkan' : 'Menonaktifkan')." pengguna {$user->username}",
            );

            return $user;
        });
    }
}
