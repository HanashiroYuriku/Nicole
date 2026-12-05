<?php

namespace App\Http\Middleware;

use Illuminate\Http\Middleware\TrustProxies as Middleware;

/**
 * Reads the trusted proxies from config/starter.php at request time, so the
 * value survives `config:cache` (bootstrap/app.php cannot call env() safely).
 */
class TrustProxies extends Middleware
{
    protected function proxies()
    {
        $value = trim((string) config('starter.trusted_proxies', ''));

        if ($value === '') {
            return null;
        }

        if ($value === '*' || $value === '**') {
            return $value;
        }

        return array_values(array_filter(array_map('trim', explode(',', $value))));
    }
}
