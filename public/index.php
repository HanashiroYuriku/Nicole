<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

/*
| Where the app lives. Two layouts work without editing this file:
|  - standard: this file is in <app>/public (local, or the domain's document root
|    pointed at <app>/public);
|  - cPanel: the contents of public/ were copied into public_html, and the app is a
|    sibling folder named APP_FOLDER (/home/user/nicole next to /home/user/public_html).
| Rename APP_FOLDER if you upload the app under another name. See DEPLOYMENT_CPANEL.md.
*/
const APP_FOLDER = 'nicole';

$base = is_file(__DIR__.'/../bootstrap/app.php')
    ? dirname(__DIR__)
    : dirname(__DIR__).'/'.APP_FOLDER;

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = $base.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

// Register the Composer autoloader...
require $base.'/vendor/autoload.php';

// Bootstrap Laravel and handle the request...
/** @var Application $app */
$app = require_once $base.'/bootstrap/app.php';

// This folder is the public path even when it isn't <app>/public, so Vite's
// build/manifest.json (assets and the Inertia asset version) is found.
$app->usePublicPath(__DIR__);

$app->handleRequest(Request::capture());
