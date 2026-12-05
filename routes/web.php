<?php

use App\Exports\TableExport;
use App\Http\Controllers\ActivityLogController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\ProfileController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\KeepAliveController;
use App\Http\Controllers\KioskController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard');

// Refreshes the session and the CSRF token of idle screens (KioskLayout).
Route::get('/keep-alive', KeepAliveController::class)
    ->middleware('throttle:30,1')
    ->name('keep-alive');

// Public kiosk screens: customers use them without signing in.
Route::prefix('kiosk')->name('kiosk.')->group(function () {
    Route::get('/', [KioskController::class, 'index'])->name('index');
    Route::get('/receipt/demo', [KioskController::class, 'receiptDemo'])->name('receipt.demo');
});

Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store'])->name('login.store');
});

// Every signed-in page: `active` signs out accounts deactivated mid-session.
Route::middleware(['auth', 'active'])->group(function () {
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');

    Route::middleware('role:admin')->group(function () {
        Route::get('/users/export/{format}', [UserController::class, 'export'])
            ->whereIn('format', TableExport::FORMATS)
            ->middleware('throttle:10,1')
            ->name('users.export');
        Route::resource('users', UserController::class)->except(['show', 'destroy']);
        Route::put('/users/{user}/password', [UserController::class, 'resetPassword'])->name('users.password');
        Route::patch('/users/{user}/toggle-active', [UserController::class, 'toggleActive'])->name('users.toggle-active');

        Route::get('/activity-logs', [ActivityLogController::class, 'index'])->name('activity-logs.index');
    });
});
