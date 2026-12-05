<?php

namespace App\Http\Controllers;

use App\Actions\Orders\CancelOrder;
use App\Actions\Orders\CompleteOrder;
use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Exports\OrdersExport;
use App\Http\Requests\Orders\CompleteOrderRequest;
use App\Models\Order;
use App\Services\ActivityLogService;
use App\Services\OrderQueryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/**
 * The cashier's queue: kiosk orders arrive as "baru" and are completed once paid,
 * or cancelled. The page polls `orders` so new orders show up without a reload.
 */
class OrderController extends Controller
{
    public function __construct(private readonly OrderQueryService $orders) {}

    public function index(Request $request): Response
    {
        $list = $this->orders->listQuery($request);

        return Inertia::render('orders/index', [
            // Closures: the polling partial reload evaluates only what it asks for.
            'orders' => fn () => $this->orders->paginate($list),
            'filters' => fn () => $list->toArray(max(1, (int) $request->query('page', 1))),
            'openCount' => fn () => Order::query()->where('status', OrderStatus::Baru)->count(),
            // The page chimes when this grows: a new kiosk order arrived.
            'latestOrderId' => fn () => (int) Order::query()->max('id'),
        ]);
    }

    public function complete(CompleteOrderRequest $request, Order $order, CompleteOrder $action): RedirectResponse
    {
        $paid = $request->validated('paid_amount');
        $action->handle($order, $request->user(), $paid === null ? null : (int) $paid);

        return back()->with('success', $order->change_amount > 0
            ? "Pesanan {$order->number} selesai. Kembalian Rp ".number_format($order->change_amount, 0, ',', '.').'.'
            : "Pesanan {$order->number} selesai.");
    }

    public function cancel(Request $request, Order $order, CancelOrder $action): RedirectResponse
    {
        $action->handle($order, $request->user());

        return back()->with('success', "Pesanan {$order->number} dibatalkan, stok dikembalikan.");
    }

    /** The receipt, from the order list. The kiosk has its own signed link (KioskController). */
    public function receipt(Order $order): Response
    {
        return KioskController::renderReceipt($order, route('orders.index'));
    }

    public function export(Request $request, string $format): HttpResponse
    {
        $list = $this->orders->listQuery($request);

        $summary = $list->describe(
            ['status' => 'Status', 'payment_method' => 'Pembayaran'],
            [
                'status' => OrderStatus::labels(),
                'payment_method' => PaymentMethod::labels(),
            ],
            'Waktu',
        );

        ActivityLogService::log('order.exported', description: 'Mengekspor daftar pesanan ('.strtoupper($format).')');

        return (new OrdersExport($this->orders->query($list), $summary))->download($format, 'pesanan');
    }
}
