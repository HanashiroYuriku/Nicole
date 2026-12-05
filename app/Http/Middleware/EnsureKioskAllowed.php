<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\IpUtils;
use Symfony\Component\HttpFoundation\Response;

/**
 * Alias `kiosk`: limits the public kiosk to the IPs in KIOSK_ALLOWED_IPS (the
 * store's LAN, say), so nobody on the internet can place orders that hold stock.
 * Signed-in staff always pass. An empty list allows everyone.
 */
class EnsureKioskAllowed
{
    public function handle(Request $request, Closure $next): Response
    {
        $allowed = array_values(array_filter(array_map(
            'trim',
            explode(',', (string) config('starter.kiosk_allowed_ips')),
        )));

        if ($allowed !== [] && $request->user() === null && ! IpUtils::checkIp((string) $request->ip(), $allowed)) {
            abort(403, 'Kiosk hanya dapat dibuka dari perangkat toko.');
        }

        return $next($request);
    }
}
