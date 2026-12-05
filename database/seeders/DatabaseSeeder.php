<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Starter accounts. Change the passwords right after the first sign-in on a
     * real server (Profil & kata sandi), or create your own admin with tinker.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['username' => 'yuriku'],
            ['name' => 'Hanashiro Yuriku', 'role' => UserRole::Admin, 'password' => 'password', 'is_active' => true],
        );

        User::updateOrCreate(
            ['username' => 'riku'],
            ['name' => 'Riku', 'role' => UserRole::Kasir, 'password' => 'password', 'is_active' => true],
        );

        // Sample catalog for trying the kiosk; a real store enters its own products.
        if (! app()->isProduction()) {
            $this->call(ProductSeeder::class);
        }
    }
}
