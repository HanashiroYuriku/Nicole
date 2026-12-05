<?php

namespace App\Http\Requests\Orders;

use App\Enums\PaymentMethod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * A kiosk checkout: product ids and quantities only. Prices are never taken from
 * the client; PlaceOrder reads them from the database.
 */
class PlaceOrderRequest extends FormRequest
{
    public const MAX_LINES = 50;

    public const MAX_QUANTITY = 999;

    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'lines' => ['required', 'array', 'min:1', 'max:'.self::MAX_LINES],
            'lines.*.product_id' => ['required', 'integer', 'distinct', Rule::exists('products', 'id')],
            'lines.*.quantity' => ['required', 'integer', 'min:1', 'max:'.self::MAX_QUANTITY],
            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'lines.required' => 'Keranjang masih kosong.',
            'lines.min' => 'Keranjang masih kosong.',
            'lines.*.product_id.exists' => 'Ada produk yang sudah tidak tersedia. Muat ulang halaman.',
            'lines.*.quantity.max' => 'Jumlah per produk maksimal :max.',
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return [
            'payment_method' => 'metode pembayaran',
        ];
    }
}
