<?php

use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\TrustProxies;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\TrustProxies as BaseTrustProxies;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function () {
            // Uploaded files, served without session/cookies (no symlink needed).
            Route::group([], base_path('routes/media.php'));
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Trusted proxies come from config/starter.php at request time.
        $middleware->replace(BaseTrustProxies::class, TrustProxies::class);

        $middleware->web(append: [
            HandleInertiaRequests::class,
        ]);

        $middleware->alias([
            'role' => EnsureUserHasRole::class,
            'active' => EnsureUserIsActive::class,
        ]);

        // Signed-in users opening /login go to their home: the kiosk or the dashboard.
        $middleware->redirectUsersTo(
            fn (Request $request) => route($request->user()?->role->homeRoute() ?? 'dashboard'),
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->respond(function (Response $response, Throwable $e, Request $request) {
            $status = $response->getStatusCode();

            // 419: the session or CSRF token expired (a screen left open too long).
            // Send the user back to where they were with a notice instead of
            // Laravel's raw "Page Expired" page. JSON callers get the 419 as is.
            if ($status === 419 && ! $request->expectsJson()) {
                return back()->with('warning', 'Sesi Anda telah berakhir. Halaman dimuat ulang, silakan ulangi aksi Anda.');
            }

            // Friendly error pages for Inertia visits and full page loads, unless
            // debugging (then Laravel's error page with the stack trace stays).
            if (
                in_array($status, [403, 404, 500, 503], true)
                && ! config('app.debug')
                && ! $request->expectsJson()
            ) {
                return Inertia::render('error', ['status' => $status])
                    ->toResponse($request)
                    ->setStatusCode($status);
            }

            return $response;
        });
    })->create();
