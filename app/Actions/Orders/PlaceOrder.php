<?php

namespace App\Actions\Orders;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\StockMovementType;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\StockService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * A kiosk checkout. Everything the customer can't be trusted with happens here, in
 * one transaction: prices come from the database, stock is checked and taken with
 * the product rows locked (two kiosks can't sell the last item twice), and the order
 * number is the day's next sequence.
 */
class PlaceOrder
{
    /**
     * @param  list<array{product_id: int, quantity: int}>  $lines  product ids are distinct (PlaceOrderRequest)
     */
    public function handle(array $lines, PaymentMethod $paymentMethod, ?User $placedBy = null): Order
    {
        $quantities = collect($lines)->mapWithKeys(
            fn (array $line) => [(int) $line['product_id'] => (int) $line['quantity']],
        );

        // Retried on deadlock: concurrent checkouts lock the same rows.
        return DB::transaction(function () use ($quantities, $paymentMethod, $placedBy) {
            /** @var Collection<int, Product> $products */
            $products = Product::query()
                ->whereKey($quantities->keys())
                ->orderBy('id') // same lock order everywhere, fewer deadlocks
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $this->ensureAvailable($products, $quantities);

            $items = $quantities->map(function (int $quantity, int $id) use ($products) {
                $product = $products[$id];

                return [
                    'product_id' => $product->id,
                    'name' => $product->name,
                    'price' => $product->price,
                    'quantity' => $quantity,
                    'line_total' => $product->price * $quantity,
                ];
            })->values();

            $rate = (float) config('starter.order_tax_rate');
            $subtotal = (int) $items->sum('line_total');
            $tax = (int) round($subtotal * $rate);

            $order = Order::create([
                'number' => $this->nextNumber(),
                'status' => OrderStatus::Baru,
                'payment_method' => $paymentMethod,
                'item_count' => (int) $items->sum('quantity'),
                'subtotal' => $subtotal,
                'tax' => $tax,
                'total' => $subtotal + $tax,
                'tax_rate' => $rate,
                'placed_by' => $placedBy?->id,
            ]);
            $order->items()->createMany($items->all());

            foreach ($products as $product) {
                if ($product->tracksStock()) {
                    StockService::move($product, -$quantities[$product->id], StockMovementType::Penjualan, $order);
                }
            }

            return $order;
        }, attempts: 3);
    }

    /**
     * @param  Collection<int, Product>  $products
     * @param  Collection<int, int>  $quantities
     */
    private function ensureAvailable(Collection $products, Collection $quantities): void
    {
        $problems = [];

        foreach ($quantities as $id => $quantity) {
            $product = $products->get($id);

            if ($product === null || ! $product->is_active) {
                $problems[] = ($product->name ?? 'Salah satu produk').' sudah tidak dijual.';
            } elseif ($product->tracksStock() && $product->stock < $quantity) {
                $problems[] = $product->stock === 0
                    ? "{$product->name} habis."
                    : "Stok {$product->name} tinggal {$product->stock}.";
            }
        }

        if ($problems !== []) {
            throw ValidationException::withMessages(['lines' => implode(' ', $problems)]);
        }
    }

    /**
     * 20261205-0007: the day's sequence, short enough to call out at the counter.
     * The locking read serializes concurrent checkouts on MySQL; the unique index
     * on `number` is the last line of defence.
     */
    private function nextNumber(): string
    {
        $prefix = now()->format('Ymd').'-';

        $last = Order::query()
            ->where('number', 'like', $prefix.'%')
            ->orderByDesc('number')
            ->lockForUpdate()
            ->value('number');

        $sequence = $last === null ? 1 : (int) substr($last, strlen($prefix)) + 1;

        return $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
    }
}
