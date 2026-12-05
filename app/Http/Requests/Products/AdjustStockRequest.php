<?php

namespace App\Http\Requests\Products;

use Illuminate\Foundation\Http\FormRequest;

/** Access is checked by the route's `role:admin`. */
class AdjustStockRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // Signed: + goods received, - count correction or damage.
            'quantity' => ['required', 'integer', 'not_in:0', 'min:-1000000', 'max:1000000'],
            'note' => ['required', 'string', 'max:200'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'quantity.not_in' => 'Jumlah tidak boleh 0.',
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return [
            'quantity' => 'jumlah',
            'note' => 'keterangan',
        ];
    }
}
