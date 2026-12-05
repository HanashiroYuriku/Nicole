<?php

use Illuminate\Support\Facades\Schedule;

/*
| Run by one cPanel cron every minute: `php artisan schedule:run`
| (DEPLOYMENT_CPANEL.md, "Cron dan antrean").
*/

// Unpaid kiosk orders give their stock back (ORDER_EXPIRE_MINUTES).
Schedule::command('orders:expire')->everyMinute()->withoutOverlapping();
