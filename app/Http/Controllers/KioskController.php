<?php

namespace App\Http\Controllers;

use App\Actions\Orders\PlaceOrder;
use App\Enums\PaymentMethod;
use App\Http\Requests\Orders\PlaceOrderRequest;
use App\Models\Order;
use App\Services\OrderQueryService;
use App\Services\ProductQueryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The self-order screen. The device signs in once with a `kiosk` account (staff may
 * open it too); customers then order without signing in themselves and pay at the
 * cashier, who completes the order on the Pesanan page.
 */
class KioskController extends Controller
{
    /** How long the receipt link shown after checkout keeps working. */
    private const RECEIPT_LINK_MINUTES = 30;

    public function index(ProductQueryService $products): Response
    {
        return Inertia::render('kiosk/index', [
            // Polled, so prices and stock stay current on a screen left open all day.
            'products' => fn () => $products->catalog(),
            'taxRate' => (float) config('starter.order_tax_rate'),
            'lowStock' => ProductQueryService::LOW_STOCK,
            'expireMinutes' => (int) config('starter.order_expire_minutes'),
        ]);
    }

    public function store(PlaceOrderRequest $request, PlaceOrder $action): RedirectResponse
    {
        $order = $action->handle(
            $request->validated('lines'),
            PaymentMethod::from($request->validated('payment_method')),
            $request->user(),
        );

        // Inertia flash: shown once by the kiosk's confirmation dialog, never kept in history.
        Inertia::flash('order', [
            'number' => $order->number,
            'total' => $order->total,
            'item_count' => $order->item_count,
            'payment_method' => $order->payment_method->value,
            'receipt_url' => URL::temporarySignedRoute(
                'kiosk.receipt',
                now()->addMinutes(self::RECEIPT_LINK_MINUTES),
                ['order' => $order->id],
            ),
        ]);

        return back();
    }

    /** GET /kiosk/orders/{order}/receipt, signed: the link only exists right after checkout. */
    public function receipt(Order $order): Response
    {
        return self::renderReceipt($order, route('kiosk.index'));
    }

    public static function renderReceipt(Order $order, string $backUrl): Response
    {
        $order->load(['items', 'placer:id,name', 'handler:id,name']);

        return Inertia::render('kiosk/receipt', [
            'order' => OrderQueryService::row($order),
            'store' => config('starter.store'),
            'backUrl' => $backUrl,
        ]);
    }
}
