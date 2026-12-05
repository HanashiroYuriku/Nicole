<?php

namespace App\Http\Requests\Products;

use App\Enums\ProductCategory;
use App\Models\Product;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Create and edit share the rules. Access is checked by the route's `role:admin`.
 * An empty stock means "not tracked" (services); the form sends "" for it.
 */
class ProductRequest extends FormRequest
{
    public const MAX_IMAGE_KB = 2048;

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'sku' => Str::upper(trim((string) $this->input('sku'))),
            'name' => trim((string) $this->input('name')),
        ]);
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        /** @var Product|null $product */
        $product = $this->route('product');

        return [
            'sku' => ['required', 'string', 'max:24', 'regex:/^[A-Z0-9-]+$/', Rule::unique('products')->ignore($product)],
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'category' => ['required', Rule::enum(ProductCategory::class)],
            'price' => ['required', 'integer', 'min:0', 'max:100000000'],
            'stock' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:'.self::MAX_IMAGE_KB],
            'remove_image' => ['boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'sku.regex' => 'SKU hanya boleh berisi huruf, angka, dan tanda hubung.',
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return [
            'sku' => 'SKU',
            'category' => 'kategori',
            'price' => 'harga',
            'stock' => 'stok',
            'image' => 'gambar',
        ];
    }
}
