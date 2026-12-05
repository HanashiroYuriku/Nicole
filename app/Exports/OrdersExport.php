<?php

namespace App\Exports;

use App\Models\Order;

/** @extends TableExport<Order> */
class OrdersExport extends TableExport
{
    public function title(): string
    {
        return 'Daftar Pesanan';
    }

    public function headings(): array
    {
        return ['Nomor', 'Waktu', 'Status', 'Pembayaran', 'Item', 'Subtotal', 'Pajak', 'Total', 'Kasir'];
    }

    public function orientation(): string
    {
        return 'landscape';
    }

    /** @param Order $row */
    public function map($row): array
    {
        return [
            $row->number,
            $row->created_at->format('d/m/Y H:i'),
            $row->status->label(),
            $row->payment_method->label(),
            $row->item_count,
            $row->subtotal,
            $row->tax,
            $row->total,
            $row->handler->name ?? '-',
        ];
    }
}
