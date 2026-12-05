<?php

namespace App\Actions\Users;

use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UpdateUser
{
    /** @param array{name: string, username: string, role: string} $data */
    public function handle(User $user, array $data, User $actor): User
    {
        // An admin can't demote themselves. Since only an active admin gets here,
        // this also means at least one active admin always remains.
        if ($user->is($actor) && $data['role'] !== $user->role->value) {
            throw ValidationException::withMessages([
                'role' => 'Anda tidak dapat mengubah peran akun sendiri.',
            ]);
        }

        return DB::transaction(function () use ($user, $data) {
            $fields = ['name', 'username', 'role'];
            $old = $user->only($fields);

            $user->update($data);

            ActivityLogService::log(
                'user.updated',
                $user,
                $old,
                $user->only($fields),
                "Mengubah pengguna {$user->username}",
            );

            return $user;
        });
    }
}
