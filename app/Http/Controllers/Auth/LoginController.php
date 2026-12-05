<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use App\Services\ActivityLogService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('auth/login');
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        $user = $request->authenticate();

        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        // Query builder update: a sign-in is not an edit, so updated_at stays.
        User::whereKey($user->getKey())->toBase()->update(['last_login_at' => now()]);
        ActivityLogService::log('auth.login', $user, description: "{$user->username} masuk");

        // A kiosk device always opens the kiosk, wherever it was sent from.
        $home = route($user->role->homeRoute(), absolute: false);

        return $user->isKiosk() ? redirect($home) : redirect()->intended($home);
    }

    public function destroy(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user !== null) {
            ActivityLogService::log('auth.logout', $user, description: "{$user->username} keluar");
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
