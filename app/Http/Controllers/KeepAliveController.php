<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET|HEAD /keep-alive
 *
 * Touching the session resets its idle timer (SESSION_LIFETIME), and the web
 * middleware re-sends the XSRF-TOKEN cookie, which Inertia reads on every
 * request. A kiosk that sits idle for hours pings this every 30 minutes, so its
 * next form submit never fails with "419 Page Expired".
 */
class KeepAliveController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        return response()
            ->json([
                // For code that posts outside Inertia (fetch, plain <form>).
                'csrf_token' => csrf_token(),
                'authenticated' => $request->user() !== null,
                'lifetime_minutes' => (int) config('session.lifetime'),
            ])
            ->header('Cache-Control', 'no-store, private');
    }
}
