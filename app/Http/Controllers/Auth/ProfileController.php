<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\UpdatePasswordRequest;
use App\Http\Requests\Auth\UpdateProfileRequest;
use App\Services\ActivityLogService;
use App\Support\UserSessions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** The signed-in user's own name and password. Username and role are changed by an admin. */
class ProfileController extends Controller
{
    public function edit(): Response
    {
        return Inertia::render('profile/edit');
    }

    public function update(UpdateProfileRequest $request): RedirectResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($user, $request) {
            $old = $user->only('name');
            $user->update($request->validated());
            ActivityLogService::log('profile.updated', $user, $old, $user->only('name'), 'Memperbarui profil');
        });

        return back()->with('success', 'Profil diperbarui.');
    }

    public function updatePassword(UpdatePasswordRequest $request): RedirectResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($user, $request) {
            $user->update(['password' => $request->validated('password')]);
            // Other devices signed in as this user are signed out; this one stays.
            UserSessions::revoke($user, $request->session()->getId());
            ActivityLogService::log('profile.password_changed', $user, description: 'Mengubah kata sandi');
        });

        return back()->with('success', 'Kata sandi diubah.');
    }
}
