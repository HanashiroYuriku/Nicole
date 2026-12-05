<?php

use App\Exports\TableExport;
use App\Http\Controllers\ActivityLogController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\ProfileController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\KeepAliveController;
use App\Http\Controllers\KioskController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\UserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Refreshes the session and the CSRF token of idle screens (KioskLayout).
Route::get('/keep-alive', KeepAliveController::class)
    ->middleware('throttle:30,1')
    ->name('keep-alive');

Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store'])->name('login.store');
});

// Every signed-in page: `active` signs out accounts deactivated mid-session.
Route::middleware(['auth', 'active'])->group(function () {
    Route::get('/', fn (Request $request) => redirect()->route($request->user()->role->homeRoute()));
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    // Kiosk screens: every role. A `kiosk` account (one per device) sees nothing else.
    Route::prefix('kiosk')->name('kiosk.')->group(function () {
        Route::get('/', [KioskController::class, 'index'])->name('index');
        Route::post('/orders', [KioskController::class, 'store'])
            ->middleware('throttle:20,1')
            ->name('orders.store');
        // Signed: only the link handed out after checkout opens it, so a kiosk
        // can't page through other orders by changing the id.
        Route::get('/orders/{order}/receipt', [KioskController::class, 'receipt'])
            ->middleware('signed')
            ->name('receipt');
    });
});

// Staff pages: not for kiosk accounts.
Route::middleware(['auth', 'active', 'role:admin,kasir'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');

    // Orders: every signed-in role (admin, kasir).
    Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/export/{format}', [OrderController::class, 'export'])
        ->whereIn('format', TableExport::FORMATS)
        ->middleware('throttle:10,1')
        ->name('orders.export');
    Route::patch('/orders/{order}/complete', [OrderController::class, 'complete'])->name('orders.complete');
    Route::patch('/orders/{order}/cancel', [OrderController::class, 'cancel'])->name('orders.cancel');
    Route::get('/orders/{order}/receipt', [OrderController::class, 'receipt'])->name('orders.receipt');

    Route::middleware('role:admin')->group(function () {
        Route::get('/products/export/{format}', [ProductController::class, 'export'])
            ->whereIn('format', TableExport::FORMATS)
            ->middleware('throttle:10,1')
            ->name('products.export');
        // Updates with an image upload arrive as POST + _method=PUT (multipart).
        Route::resource('products', ProductController::class)->except(['show', 'destroy']);
        Route::patch('/products/{product}/toggle-active', [ProductController::class, 'toggleActive'])->name('products.toggle-active');
        Route::post('/products/{product}/stock', [ProductController::class, 'adjustStock'])->name('products.stock');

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
