<?php

namespace App\Exports;

use App\Models\Product;

/** @extends TableExport<Product> */
class ProductsExport extends TableExport
{
    public function title(): string
    {
        return 'Daftar Produk';
    }

    public function headings(): array
    {
        return ['SKU', 'Nama', 'Kategori', 'Harga', 'Stok', 'Status', 'Diubah'];
    }

    /** @param Product $row */
    public function map($row): array
    {
        return [
            $row->sku,
            $row->name,
            $row->category->label(),
            $row->price,
            $row->stock ?? 'Tidak dihitung',
            $row->is_active ? 'Aktif' : 'Nonaktif',
            $row->updated_at->format('d/m/Y H:i'),
        ];
    }
}
