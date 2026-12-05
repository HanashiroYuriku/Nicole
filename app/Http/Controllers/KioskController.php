<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class KioskController extends Controller
{
    /**
     * Demo screen for KioskLayout: `serverTime` is refreshed by usePolling
     * (a partial reload of this one prop), the way a queue board or an order
     * status screen would refresh its data without WebSockets.
     */
    public function index(): Response
    {
        return Inertia::render('kiosk/index', [
            'serverTime' => fn () => now()->toIso8601String(),
        ]);
    }

    /** Sample data for ThermalReceiptLayout. A real module passes its transaction. */
    public function receiptDemo(): Response
    {
        return Inertia::render('kiosk/receipt-demo', [
            'receipt' => [
                'store' => [
                    'name' => config('app.name'),
                    'address' => 'Jl. Contoh No. 1, Kota',
                    'phone' => '0812-0000-0000',
                ],
                'number' => 'TRX-'.now()->format('Ymd').'-0001',
                'cashier' => 'Kasir Demo',
                'issued_at' => now()->toIso8601String(),
                'lines' => [
                    ['name' => 'Kopi Susu Gula Aren', 'qty' => 2, 'price' => 18000],
                    ['name' => 'Roti Bakar Cokelat Keju Spesial', 'qty' => 1, 'price' => 22000],
                    ['name' => 'Air Mineral 600ml', 'qty' => 3, 'price' => 5000],
                ],
                'paid' => 100000,
                'payment_method' => 'Tunai',
            ],
        ]);
    }
}
