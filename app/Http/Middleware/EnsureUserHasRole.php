<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Route guard by role: `->middleware('role:admin')` or `role:admin,kasir`.
 * Put it after `auth`. Hiding a menu entry is not enough; protect the route.
 */
class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        // A kiosk device that lands on a staff page (an old bookmark, the browser's
        // start page) goes back to its screen instead of an error.
        if ($user instanceof User && $user->isKiosk() && ! $user->hasRole(...$roles) && $request->isMethod('GET')) {
            return redirect()->route($user->role->homeRoute());
        }

        abort_unless($user instanceof User && $user->hasRole(...$roles), 403);

        return $next($request);
    }
}
