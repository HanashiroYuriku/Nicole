<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\User;
use App\Providers\AppServiceProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Tahap 2 safeguards: keep-alive, 419 handling, asset versioning, https/proxies,
 * media without symlink, flash bridge and error pages.
 */
class CoreSafeguardsTest extends TestCase
{
    use RefreshDatabase;

    public function test_keep_alive_returns_a_fresh_token_and_is_not_cached(): void
    {
        $response = $this->getJson('/keep-alive');

        $response->assertOk()
            ->assertJsonStructure(['csrf_token', 'authenticated', 'lifetime_minutes'])
            ->assertJsonPath('authenticated', false);

        $this->assertNotEmpty($response->json('csrf_token'));
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
    }

    public function test_expired_csrf_token_redirects_back_with_a_warning(): void
    {
        Route::middleware('web')->post('/_test/expired', fn () => throw new TokenMismatchException);

        $this->from('/dashboard')
            ->post('/_test/expired')
            ->assertRedirect('/dashboard')
            ->assertSessionHas('warning');
    }

    public function test_expired_csrf_token_stays_419_for_json_callers(): void
    {
        Route::middleware('web')->post('/_test/expired', fn () => throw new TokenMismatchException);

        $this->postJson('/_test/expired')->assertStatus(419);
    }

    public function test_asset_version_is_the_hash_of_the_vite_manifest(): void
    {
        $manifest = public_path('build/manifest.json');
        if (! is_file($manifest)) {
            $this->markTestSkipped('Run `npm run build` first.');
        }

        $version = (new HandleInertiaRequests)->version(Request::create('/'));

        $this->assertSame(hash_file('xxh128', $manifest), $version);
    }

    public function test_a_stale_asset_version_forces_a_full_reload(): void
    {
        $this->actingAs(User::factory()->create())
            ->get('/dashboard', ['X-Inertia' => 'true', 'X-Inertia-Version' => 'old-build'])
            ->assertStatus(409)
            ->assertHeader('X-Inertia-Location');
    }

    public function test_force_https_makes_generated_urls_https(): void
    {
        config(['starter.force_https' => true]);
        (new AppServiceProvider($this->app))->boot();

        $this->assertStringStartsWith('https://', route('dashboard'));

        URL::forceScheme(null);
    }

    public function test_forwarded_https_from_a_trusted_proxy_is_honoured(): void
    {
        config(['starter.trusted_proxies' => '*']);
        Route::middleware('web')->get('/_test/secure', fn (Request $request) => [
            'secure' => $request->isSecure(),
            'ip' => $request->ip(),
        ]);

        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.1'])
            ->withHeaders(['X-Forwarded-Proto' => 'https', 'X-Forwarded-For' => '203.0.113.9'])
            ->get('/_test/secure')
            ->assertJson(['secure' => true, 'ip' => '203.0.113.9']);
    }

    public function test_forwarded_headers_are_ignored_without_trusted_proxies(): void
    {
        config(['starter.trusted_proxies' => '']);
        Route::middleware('web')->get('/_test/secure', fn (Request $request) => [
            'secure' => $request->isSecure(),
        ]);

        $this->withHeaders(['X-Forwarded-Proto' => 'https'])
            ->get('/_test/secure')
            ->assertJson(['secure' => false]);
    }

    public function test_media_route_serves_public_files_with_cache_headers(): void
    {
        Storage::fake('public');
        Storage::disk('public')->putFileAs('menus', UploadedFile::fake()->image('nasi.jpg'), 'nasi.jpg');

        $response = $this->get('/media/menus/nasi.jpg');

        $response->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertNotNull($response->headers->get('ETag'));
        $this->assertStringContainsString('max-age=', $response->headers->get('Cache-Control'));
        $this->assertNull($response->headers->get('Set-Cookie'), 'Media responses must not start a session.');

        $this->get('/media/menus/nasi.jpg', ['If-None-Match' => $response->headers->get('ETag')])
            ->assertStatus(304);
    }

    public function test_media_route_rejects_traversal_hidden_and_missing_files(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('.htaccess', 'deny');

        $this->get('/media/../.env')->assertNotFound();
        $this->get('/media/.htaccess')->assertNotFound();
        $this->get('/media/tidak-ada.jpg')->assertNotFound();
    }

    public function test_session_flash_reaches_the_page_as_inertia_flash(): void
    {
        $this->actingAs(User::factory()->create());

        $this->withSession(['success' => 'Data tersimpan'])
            ->get('/dashboard')
            ->assertInertia(fn (Assert $page) => $page->component('dashboard'));

        $page = $this->withSession(['success' => 'Data tersimpan'])
            ->get('/dashboard', ['X-Inertia' => 'true', 'X-Inertia-Version' => $this->currentVersion()])
            ->assertOk()
            ->json();

        $this->assertSame('Data tersimpan', $page['flash']['success'] ?? null);
    }

    public function test_unknown_page_renders_the_inertia_error_page_when_not_debugging(): void
    {
        config(['app.debug' => false]);

        $this->get('/halaman-yang-tidak-ada')
            ->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 404));
    }

    public function test_shared_props_contain_app_name_and_guest_user(): void
    {
        $this->get('/login')->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('app.name', config('app.name'))
            ->where('auth.user', null));
    }

    public function test_shared_props_contain_the_signed_in_user(): void
    {
        $user = User::factory()->admin()->create(['username' => 'yuriku']);

        $this->actingAs($user)->get('/dashboard')->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('auth.user.username', 'yuriku')
            ->where('auth.user.role', 'admin')
            ->missing('auth.user.password')
            ->has('system.php'));
    }

    private function currentVersion(): string
    {
        return (string) (new HandleInertiaRequests)->version(Request::create('/'));
    }
}
