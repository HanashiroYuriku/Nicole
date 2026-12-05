<?php

namespace App\Actions\Users;

use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Support\Facades\DB;

class CreateUser
{
    /** @param array{name: string, username: string, role: string, password: string} $data */
    public function handle(array $data): User
    {
        return DB::transaction(function () use ($data) {
            $user = User::create($data);

            ActivityLogService::log(
                'user.created',
                $user,
                new: $user->only('name', 'username', 'role', 'is_active'),
                description: "Menambah pengguna {$user->username}",
            );

            return $user;
        });
    }
}
