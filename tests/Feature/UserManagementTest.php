<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create(['name' => 'Hanashiro Yuriku', 'username' => 'yuriku']);
    }

    public function test_cashiers_cannot_open_admin_pages(): void
    {
        $kasir = User::factory()->create();

        $this->actingAs($kasir)->get('/users')->assertForbidden();
        $this->actingAs($kasir)->get('/activity-logs')->assertForbidden();
        $this->actingAs($kasir)->get('/users/export/xlsx')->assertForbidden();
    }

    public function test_the_list_applies_search_filters_and_sort_and_echoes_them(): void
    {
        User::factory()->create(['name' => 'Riku', 'username' => 'riku']);
        User::factory()->inactive()->create(['name' => 'Riku Cadangan', 'username' => 'riku2']);
        User::factory()->create(['name' => 'Kasir Lain', 'username' => 'lain']);

        $this->actingAs($this->admin)
            ->get('/users?q=riku&role=kasir&status=active&sort=-username&per_page=20&bogus=1')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('users/index')
                ->has('users.data', 1)
                ->where('users.data.0.username', 'riku')
                ->where('filters', [
                    'q' => 'riku',
                    'role' => 'kasir',
                    'status' => 'active',
                    'sort' => '-username',
                    'per_page' => 20,
                ]));
    }

    public function test_invalid_list_params_fall_back_to_defaults(): void
    {
        $this->actingAs($this->admin)
            ->get('/users?sort=password&per_page=999&role=superadmin&date_from=2026-02-31')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('filters', []));
    }

    public function test_the_date_range_filters_on_creation_date(): void
    {
        Carbon::setTestNow('2026-01-10 09:00');
        User::factory()->create(['username' => 'januari']);
        Carbon::setTestNow('2026-03-10 09:00');
        User::factory()->create(['username' => 'maret']);
        Carbon::setTestNow();

        $this->actingAs($this->admin)
            ->get('/users?date_from=2026-01-01&date_to=2026-01-31')
            ->assertInertia(fn (Assert $page) => $page
                ->has('users.data', 1)
                ->where('users.data.0.username', 'januari'));
    }

    public function test_admins_can_create_a_user(): void
    {
        $this->actingAs($this->admin)
            ->post('/users', [
                'name' => 'Riku',
                'username' => 'Riku',
                'role' => 'kasir',
                'password' => 'rahasia123',
                'password_confirmation' => 'rahasia123',
            ])
            ->assertRedirect('/users')
            ->assertSessionHas('success');

        $user = User::where('username', 'riku')->firstOrFail();
        $this->assertTrue($user->is_active);

        $log = ActivityLog::where('action', 'user.created')->firstOrFail();
        $this->assertSame($this->admin->id, $log->user_id);
        $this->assertArrayNotHasKey('password', $log->properties['new']);
    }

    public function test_usernames_are_unique_and_validated_in_indonesian(): void
    {
        $this->actingAs($this->admin)
            ->post('/users', [
                'name' => 'Yuriku Lain',
                'username' => 'yuriku',
                'role' => 'kasir',
                'password' => 'pendek',
                'password_confirmation' => 'beda',
            ])
            ->assertSessionHasErrors([
                'username' => 'Username sudah digunakan.',
                'password',
            ]);
    }

    public function test_admins_can_update_a_user_and_the_change_is_logged(): void
    {
        $kasir = User::factory()->create(['name' => 'Riku', 'username' => 'riku']);

        $this->actingAs($this->admin)
            ->put("/users/{$kasir->id}", ['name' => 'Riku', 'username' => 'riku', 'role' => 'admin'])
            ->assertRedirect('/users');

        $this->assertTrue($kasir->fresh()->isAdmin());
        $log = ActivityLog::where('action', 'user.updated')->firstOrFail();
        $this->assertSame(['old' => ['role' => 'kasir'], 'new' => ['role' => 'admin']], $log->properties);
    }

    public function test_admins_cannot_demote_or_deactivate_themselves(): void
    {
        $this->actingAs($this->admin)
            ->put("/users/{$this->admin->id}", ['name' => 'Yuriku', 'username' => 'yuriku', 'role' => 'kasir'])
            ->assertSessionHasErrors('role');

        $this->patch("/users/{$this->admin->id}/toggle-active")->assertSessionHasErrors('is_active');

        $this->admin->refresh();
        $this->assertTrue($this->admin->isAdmin());
        $this->assertTrue($this->admin->is_active);
    }

    public function test_admins_can_deactivate_and_reactivate_a_user(): void
    {
        $kasir = User::factory()->create();

        $this->actingAs($this->admin)->patch("/users/{$kasir->id}/toggle-active")->assertSessionHas('success');
        $this->assertFalse($kasir->fresh()->is_active);

        $this->patch("/users/{$kasir->id}/toggle-active");
        $this->assertTrue($kasir->fresh()->is_active);

        $this->assertSame(
            ['user.deactivated', 'user.activated'],
            ActivityLog::orderBy('id')->pluck('action')->all(),
        );
    }

    public function test_admins_can_reset_a_password(): void
    {
        $kasir = User::factory()->create();
        $oldToken = $kasir->remember_token;

        $this->actingAs($this->admin)
            ->put("/users/{$kasir->id}/password", [
                'password' => 'sandibaru1',
                'password_confirmation' => 'sandibaru1',
            ])
            ->assertSessionHas('success');

        $kasir->refresh();
        $this->assertTrue(password_verify('sandibaru1', $kasir->password));
        $this->assertNotSame($oldToken, $kasir->remember_token);
    }

    public function test_the_export_downloads_excel_and_pdf_with_the_active_filters(): void
    {
        User::factory()->create(['username' => 'riku']);

        $xlsx = $this->actingAs($this->admin)->get('/users/export/xlsx?role=kasir');
        $xlsx->assertOk()->assertDownload();
        $this->assertStringContainsString('pengguna-', $xlsx->headers->get('Content-Disposition'));
        $this->assertStringEndsWith('.xlsx', $xlsx->headers->get('Content-Disposition'));

        $pdf = $this->get('/users/export/pdf?role=kasir');
        $pdf->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringStartsWith('%PDF', $pdf->getContent());

        $this->get('/users/export/csv')->assertNotFound();
        $this->assertSame(2, ActivityLog::where('action', 'user.exported')->count());
    }

    public function test_admins_can_browse_the_activity_log(): void
    {
        $kasir = User::factory()->create(['username' => 'riku']);
        $this->actingAs($this->admin)->patch("/users/{$kasir->id}/toggle-active");

        $this->get('/activity-logs?action=user.deactivated&q=riku')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('activity-logs/index')
                ->has('logs.data', 1)
                ->where('logs.data.0.user.username', 'yuriku')
                ->where('actions', ['user.deactivated']));
    }
}
