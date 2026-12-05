<?php

namespace App\Providers;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // cPanel SSL often ends at a proxy, so PHP sees http:// and would build
        // http:// URLs (mixed content). See config/starter.php.
        if (config('starter.force_https')) {
            URL::forceScheme('https');
        }

        // Older MySQL/MariaDB on shared hosts limit index keys to 767 bytes; with
        // utf8mb4 that is 191 characters per indexed string column.
        Schema::defaultStringLength(191);

        // Catch lazy loading (N+1), silently discarded attributes and missing
        // attributes while developing; never throw in production.
        Model::shouldBeStrict(! $this->app->isProduction());
    }
}
