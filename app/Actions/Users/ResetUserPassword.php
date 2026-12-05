<?php

namespace App\Actions\Users;

use App\Models\User;
use App\Services\ActivityLogService;
use App\Support\UserSessions;
use Illuminate\Support\Facades\DB;

class ResetUserPassword
{
    /**
     * Sets a new password chosen by the admin and signs the user out on every device
     * (except the admin's own session when they reset their own password).
     */
    public function handle(User $user, string $password, ?string $currentSessionId = null): void
    {
        DB::transaction(function () use ($user, $password, $currentSessionId) {
            $user->update(['password' => $password]);
            UserSessions::revoke($user, $currentSessionId);

            ActivityLogService::log(
                'user.password_reset',
                $user,
                description: "Mengatur ulang kata sandi {$user->username}",
            );
        });
    }
}
