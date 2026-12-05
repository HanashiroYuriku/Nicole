<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_sent_to_the_login_page(): void
    {
        $this->get('/dashboard')->assertRedirect('/login');
        $this->get('/login')->assertOk()->assertInertia(fn (Assert $page) => $page->component('auth/login'));
    }

    public function test_the_kiosk_needs_a_signed_in_account(): void
    {
        $this->get('/kiosk')->assertRedirect('/login');
        $this->post('/kiosk/orders', [])->assertRedirect('/login');
        $this->get('/')->assertRedirect('/login');
    }

    public function test_a_kiosk_account_only_sees_the_kiosk(): void
    {
        $kiosk = User::factory()->kiosk()->create(['username' => 'kiosk']);

        // Lands on the kiosk even when the login was triggered by a staff page.
        $this->get('/orders');
        $this->post('/login', ['username' => 'kiosk', 'password' => 'password'])
            ->assertRedirect('/kiosk');

        $this->actingAs($kiosk)->get('/')->assertRedirect('/kiosk');
        $this->actingAs($kiosk)->get('/login')->assertRedirect('/kiosk');
        $this->actingAs($kiosk)->get('/kiosk')->assertOk();

        // Staff pages send it back to the kiosk; anything else is refused.
        foreach (['/dashboard', '/orders', '/profile', '/products', '/users'] as $url) {
            $this->actingAs($kiosk)->get($url)->assertRedirect('/kiosk');
        }
        $this->actingAs($kiosk)->put('/profile/password', [])->assertForbidden();
        $this->actingAs($kiosk)->post('/products', [])->assertForbidden();
    }

    public function test_users_sign_in_with_their_username(): void
    {
        $user = User::factory()->create(['username' => 'riku']);

        $this->post('/login', ['username' => ' Riku ', 'password' => 'password'])
            ->assertRedirect('/dashboard');

        $this->assertAuthenticatedAs($user);
        $this->assertNotNull($user->fresh()->last_login_at);
        $this->assertDatabaseHas('activity_logs', ['action' => 'auth.login', 'user_id' => $user->id]);
    }

    public function test_a_wrong_password_is_rejected_in_indonesian(): void
    {
        User::factory()->create(['username' => 'riku']);

        $this->from('/login')
            ->post('/login', ['username' => 'riku', 'password' => 'salah'])
            ->assertRedirect('/login')
            ->assertSessionHasErrors(['username' => 'Username atau kata sandi salah.']);

        $this->assertGuest();
    }

    public function test_sign_in_is_rate_limited(): void
    {
        User::factory()->create(['username' => 'riku']);

        foreach (range(1, 5) as $_) {
            $this->post('/login', ['username' => 'riku', 'password' => 'salah']);
        }

        $this->post('/login', ['username' => 'riku', 'password' => 'password'])
            ->assertSessionHasErrors('username');

        $this->assertGuest();
        $this->assertStringContainsString('Terlalu banyak percobaan', session('errors')->first('username'));
    }

    public function test_inactive_users_cannot_sign_in(): void
    {
        User::factory()->inactive()->create(['username' => 'riku']);

        $this->post('/login', ['username' => 'riku', 'password' => 'password'])
            ->assertSessionHasErrors(['username' => 'Akun ini dinonaktifkan. Hubungi admin.']);

        $this->assertGuest();
    }

    public function test_a_user_deactivated_mid_session_is_signed_out(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->get('/dashboard')->assertOk();

        $user->update(['is_active' => false]);

        $this->get('/dashboard')
            ->assertRedirect('/login')
            ->assertSessionHas('error');
        $this->assertGuest();
    }

    public function test_users_can_sign_out(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post('/logout')->assertRedirect('/login');

        $this->assertGuest();
        $this->assertSame(1, ActivityLog::where('action', 'auth.logout')->count());
    }

    public function test_users_can_update_their_name_but_not_their_role(): void
    {
        $user = User::factory()->create(['name' => 'Riku']);

        $this->actingAs($user)
            ->patch('/profile', ['name' => 'Riku Hanashiro', 'role' => 'admin'])
            ->assertSessionHasNoErrors();

        $user->refresh();
        $this->assertSame('Riku Hanashiro', $user->name);
        $this->assertSame('kasir', $user->role->value);
    }

    public function test_changing_the_password_needs_the_current_one(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->put('/profile/password', [
                'current_password' => 'salah',
                'password' => 'rahasia-baru',
                'password_confirmation' => 'rahasia-baru',
            ])
            ->assertSessionHasErrors(['current_password' => 'Kata sandi salah.']);

        $this->put('/profile/password', [
            'current_password' => 'password',
            'password' => 'rahasia-baru',
            'password_confirmation' => 'rahasia-baru',
        ])->assertSessionHasNoErrors();

        $this->assertTrue(password_verify('rahasia-baru', $user->fresh()->password));
    }
}
