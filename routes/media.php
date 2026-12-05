<?php

use App\Http\Controllers\MediaController;
use Illuminate\Support\Facades\Route;

/*
| Loaded without the "web" middleware group (see bootstrap/app.php): no session
| and no cookies, so the browser and any proxy may cache these responses.
*/

Route::get('/media/{path}', MediaController::class)
    ->where('path', '.*')
    ->name('media.show');
