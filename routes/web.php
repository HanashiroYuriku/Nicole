<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\KeepAliveController;
use App\Http\Controllers\KioskController;
use Illuminate\Support\Facades\Route;

/*
| Tahap 2: routes for the layouts and core utilities. Authentication, RBAC and
| the reference modules (users, activity log, exports) are added in Tahap 3,
| which also puts these pages behind the `auth` + `active` middleware.
*/

Route::redirect('/', '/dashboard');

// Refreshes the session and the CSRF token of idle screens (KioskLayout).
Route::get('/keep-alive', KeepAliveController::class)
    ->middleware('throttle:30,1')
    ->name('keep-alive');

Route::get('/dashboard', DashboardController::class)->name('dashboard');

Route::prefix('kiosk')->name('kiosk.')->group(function () {
    Route::get('/', [KioskController::class, 'index'])->name('index');
    Route::get('/receipt/demo', [KioskController::class, 'receiptDemo'])->name('receipt.demo');
});
