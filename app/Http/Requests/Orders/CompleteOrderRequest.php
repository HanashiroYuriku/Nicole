<?php

namespace App\Http\Requests\Orders;

use Illuminate\Foundation\Http\FormRequest;

/** Whether the amount covers the total is checked by CompleteOrder, which knows the order. */
class CompleteOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'paid_amount' => ['nullable', 'integer', 'min:0', 'max:100000000'],
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return [
            'paid_amount' => 'uang diterima',
        ];
    }
}
