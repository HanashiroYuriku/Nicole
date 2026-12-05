<?php

/*
|--------------------------------------------------------------------------
| Starter template settings
|--------------------------------------------------------------------------
|
| Every switch the template adds on top of Laravel lives here, so it can be
| read with config() (which keeps working after `php artisan config:cache`,
| unlike env() outside the config folder).
|
*/

return [

    /*
    | Force every generated URL (route(), url(), asset(), Ziggy) to https://.
    | Needed on cPanel when SSL ends at a proxy and PHP sees plain http, which
    | otherwise produces mixed-content URLs. On by default in production.
    */
    'force_https' => (bool) env('FORCE_HTTPS', env('APP_ENV') === 'production'),

    /*
    | Proxies whose X-Forwarded-* headers are trusted (client IP, scheme, host).
    | "*" trusts the machine that connects to PHP, which is right when the site
    | is only reachable through the host's proxy (LiteSpeed, nginx, Cloudflare).
    | If clients can reach PHP directly, list the proxy IPs instead, otherwise
    | they can spoof their IP address. Empty disables forwarded headers.
    */
    'trusted_proxies' => env('TRUSTED_PROXIES', '*'),

    /*
    | How uploaded files on the "public" disk get their URL (App\Support\MediaUrl):
    |  - "route": served by MediaController at /media/{path}. Needs no symlink,
    |    so it works on hosts that block symlink() / `storage:link`.
    |  - "url": the disk's own URL. Use it after `storage:link` succeeded, or
    |    with PUBLIC_DISK_ROOT pointing inside public_html (see filesystems.php).
    */
    'media' => [
        'serve_mode' => env('MEDIA_SERVE_MODE', 'route'),
        'disk' => 'public',
        'max_age' => (int) env('MEDIA_CACHE_MAX_AGE', 60 * 60 * 24 * 7),
    ],

    /*
    | The store printed on receipts.
    */
    'store' => [
        'name' => env('STORE_NAME', env('APP_NAME', 'Laravel')),
        'address' => env('STORE_ADDRESS', ''),
        'phone' => env('STORE_PHONE', ''),
    ],

    /*
    | Tax added to every order, as a fraction: 0.11 = PPN 11%. 0 (the default)
    | hides the tax line; most cooperatives are not VAT-registered (non-PKP).
    | The rate is saved on each order, so changing it leaves old receipts as they were.
    */
    'order_tax_rate' => (float) env('ORDER_TAX_RATE', 0),

    /*
    | Kiosk orders still "baru" after this many minutes are cancelled and their
    | stock returned (`orders:expire`, run by the scheduler: see the cron in
    | DEPLOYMENT_CPANEL.md). 0 turns it off.
    */
    'order_expire_minutes' => (int) env('ORDER_EXPIRE_MINUTES', 30),

    /*
    | Who may use the public kiosk without signing in: comma-separated IPs or CIDR
    | ranges, e.g. "192.168.1.0/24" for the store's LAN. Empty allows everyone.
    | Signed-in staff can always open it. Needs correct client IPs (TRUSTED_PROXIES).
    */
    'kiosk_allowed_ips' => env('KIOSK_ALLOWED_IPS', ''),

];
