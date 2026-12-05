<?php

namespace App\Http\Controllers;

use App\Actions\Products\AdjustStock;
use App\Actions\Products\CreateProduct;
use App\Actions\Products\ToggleProductActive;
use App\Actions\Products\UpdateProduct;
use App\Enums\ProductCategory;
use App\Exports\ProductsExport;
use App\Http\Requests\Products\AdjustStockRequest;
use App\Http\Requests\Products\ProductRequest;
use App\Models\Product;
use App\Services\ActivityLogService;
use App\Services\ProductQueryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/** The kiosk's catalog (admin). Same shape as UserController. */
class ProductController extends Controller
{
    public function __construct(private readonly ProductQueryService $products) {}

    public function index(Request $request): Response
    {
        $list = $this->products->listQuery($request);
        $products = $this->products->paginate($list);

        return Inertia::render('products/index', [
            'products' => $products,
            'filters' => $list->toArray($products->currentPage()),
            'lowStock' => ProductQueryService::LOW_STOCK,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('products/create', [
            'maxImageKb' => ProductRequest::MAX_IMAGE_KB,
        ]);
    }

    public function store(ProductRequest $request, CreateProduct $action): RedirectResponse
    {
        $product = $action->handle($request->validated());

        return redirect()->route('products.index')
            ->with('success', "Produk {$product->name} ditambahkan.");
    }

    public function edit(Product $product): Response
    {
        return Inertia::render('products/edit', [
            'product' => ProductQueryService::row($product),
            'movements' => ProductQueryService::movements($product),
            'maxImageKb' => ProductRequest::MAX_IMAGE_KB,
        ]);
    }

    public function update(ProductRequest $request, Product $product, UpdateProduct $action): RedirectResponse
    {
        $action->handle($product, $request->validated());

        return redirect()->route('products.index')
            ->with('success', "Produk {$product->name} diperbarui.");
    }

    public function toggleActive(Product $product, ToggleProductActive $action): RedirectResponse
    {
        $action->handle($product);

        return back()->with('success', $product->is_active
            ? "{$product->name} tampil lagi di kiosk."
            : "{$product->name} disembunyikan dari kiosk.");
    }

    public function adjustStock(AdjustStockRequest $request, Product $product, AdjustStock $action): RedirectResponse
    {
        $action->handle($product, (int) $request->validated('quantity'), $request->validated('note'));

        return back()->with('success', "Stok {$product->name} sekarang {$product->stock}.");
    }

    public function export(Request $request, string $format): HttpResponse
    {
        $list = $this->products->listQuery($request);

        $summary = $list->describe(
            ['category' => 'Kategori', 'status' => 'Status', 'stock' => 'Stok'],
            [
                'category' => ProductCategory::labels(),
                'status' => ['active' => 'Aktif', 'inactive' => 'Nonaktif'],
                'stock' => ['out' => 'Habis', 'low' => 'Menipis', 'untracked' => 'Tidak dihitung'],
            ],
            'Diubah',
        );

        ActivityLogService::log('product.exported', description: 'Mengekspor daftar produk ('.strtoupper($format).')');

        return (new ProductsExport($this->products->query($list), $summary))->download($format, 'produk');
    }
}
