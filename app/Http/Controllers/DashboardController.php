<?php

namespace App\Http\Controllers;

use App\Services\OrderQueryService;
use Illuminate\Foundation\Application;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * The dashboard shows how this install is configured, which is the first
     * thing to check after deploying to a new cPanel account, plus today's sales
     * from the example order module. Replace or extend it per project.
     */
    public function __invoke(OrderQueryService $orders): Response
    {
        return Inertia::render('dashboard', [
            'today' => fn () => $orders->today(),
            'system' => [
                'php' => PHP_VERSION,
                'laravel' => Application::VERSION,
                'environment' => app()->environment(),
                'debug' => (bool) config('app.debug'),
                'timezone' => config('app.timezone'),
                'session_driver' => config('session.driver'),
                'cache_store' => config('cache.default'),
                'queue_connection' => config('queue.default'),
                'media_serve_mode' => config('starter.media.serve_mode'),
                'force_https' => (bool) config('starter.force_https'),
            ],
        ]);
    }
}
