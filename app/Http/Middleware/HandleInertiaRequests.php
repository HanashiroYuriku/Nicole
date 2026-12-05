<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Middleware;
use Symfony\Component\HttpFoundation\Response;

class HandleInertiaRequests extends Middleware
{
    /**
     * Session flash keys turned into Inertia flash data (page.flash on the
     * client). `return back()->with('success', '...')` and
     * `Inertia::flash('success', '...')` both end up as one toast.
     */
    public const FLASH_KEYS = ['success', 'error', 'warning', 'info'];

    protected $rootView = 'app';

    /** Memoized per request: the manifest is hashed once, not on every call. */
    private ?string $assetVersion = null;

    public function handle(Request $request, Closure $next): Response
    {
        $this->bridgeSessionFlash($request);

        return parent::handle($request, $next);
    }

    /**
     * Asset version = hash of the Vite manifest. Uploading a new `npm run build`
     * changes it, the client sees a version mismatch on its next visit and does a
     * full reload, so kiosk/cashier screens never keep running stale JS.
     */
    public function version(Request $request): ?string
    {
        if ($this->assetVersion !== null) {
            return $this->assetVersion;
        }

        $manifest = public_path('build/manifest.json');

        return $this->assetVersion = is_file($manifest)
            ? hash_file('xxh128', $manifest)
            : parent::version($request);
    }

    /**
     * Props every page receives. Keep this small: it is sent on every visit.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'app' => [
                'name' => config('app.name'),
            ],
            'auth' => [
                'user' => fn () => $this->sharedUser($request),
            ],
        ];
    }

    /**
     * The signed-in user as the client sees it (resources/js/types: User).
     *
     * @return array<string, mixed>|null
     */
    private function sharedUser(Request $request): ?array
    {
        $user = $request->user();

        if ($user === null) {
            return null;
        }

        return [
            'id' => $user->getKey(),
            'name' => $user->name,
            'username' => $user->username ?? null,
            'role' => $user->role ?? null,
            'is_active' => (bool) ($user->is_active ?? true),
        ];
    }

    /**
     * Moves classic session flashes (`->with('success', ...)`) into Inertia's
     * flash data, which the client receives once and never stores in history,
     * so a toast is not shown again on back/forward or a polling reload.
     */
    private function bridgeSessionFlash(Request $request): void
    {
        if (! $request->hasSession()) {
            return;
        }

        $session = $request->session();

        foreach (self::FLASH_KEYS as $key) {
            if ($session->has($key)) {
                Inertia::flash($key, $session->get($key));
                $session->forget($key);
            }
        }
    }
}
