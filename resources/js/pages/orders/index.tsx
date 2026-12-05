import { useMemo, useState } from "react";
import { Head, Link } from "@inertiajs/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  BanIcon,
  CheckIcon,
  EyeIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  MonitorIcon,
  MoreHorizontalIcon,
  PrinterIcon,
} from "lucide-react";
import { toast } from "sonner";
import { route } from "ziggy-js";

import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/components/data-table/use-data-table";
import { useTableQuery } from "@/components/data-table/use-table-query";
import { DateRangeFilter } from "@/components/date-range-filter";
import { DownloadButton } from "@/components/download-button";
import { OrderDetailDialog } from "@/components/orders/order-detail-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePolling } from "@/hooks/use-polling";
import {
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  PAYMENT_LABELS,
  PAYMENT_OPTIONS,
} from "@/lib/orders";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";
import { visit } from "@/lib/visit";
import type { FilterParams, OrderRow, PageProps, PaginatedData } from "@/types";

type Props = PageProps<{
  orders: PaginatedData<OrderRow>;
  filters: FilterParams;
  openCount: number;
}>;

type Decision = { order: OrderRow; action: "complete" | "cancel" };

const POLL_MS = 10_000;

/**
 * The cashier's queue. New kiosk orders appear by polling (no WebSocket on shared hosting);
 * the cashier takes the payment, then marks the order "Selesai", or cancels it and the stock
 * goes back.
 */
export default function OrderIndex({ orders, filters, openCount }: Props) {
  const [detailId, setDetailId] = useState<number | null>(null);
  const [deciding, setDeciding] = useState<Decision | null>(null);
  // Looked up by id, so the open dialog shows the polled, current state of the order.
  const detail = orders.data.find((order) => order.id === detailId) ?? null;

  const state = useTableQuery({
    filters,
    filterKeys: ["status", "payment_method"],
    only: ["orders", "filters", "openCount"],
    defaultSort: "-created_at",
  });
  usePolling({ only: ["orders", "openCount"], intervalMs: POLL_MS, enabled: !state.processing });

  const columns = useMemo<ColumnDef<OrderRow>[]>(
    () => [
      {
        accessorKey: "number",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Nomor" />,
        cell: ({ row }) => (
          <button
            type="button"
            className="flex flex-col items-start text-left hover:underline"
            onClick={() => setDetailId(row.original.id)}
          >
            <span className="font-mono font-medium">{row.original.number}</span>
            <span className="line-clamp-1 text-xs text-muted-foreground">
              {row.original.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}
            </span>
          </button>
        ),
        enableHiding: false,
        meta: { label: "Nomor" },
      },
      {
        accessorKey: "created_at",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Waktu" />,
        cell: ({ row }) => formatDateTime(row.original.created_at),
        meta: { label: "Waktu" },
      },
      {
        accessorKey: "status",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
        cell: ({ row }) => (
          <Badge variant={ORDER_STATUS_BADGE[row.original.status]}>
            {ORDER_STATUS_LABELS[row.original.status]}
          </Badge>
        ),
        meta: { label: "Status", filterOptions: ORDER_STATUS_OPTIONS },
      },
      {
        accessorKey: "payment_method",
        header: "Pembayaran",
        cell: ({ row }) => PAYMENT_LABELS[row.original.payment_method],
        enableSorting: false,
        meta: { label: "Pembayaran", filterOptions: PAYMENT_OPTIONS },
      },
      {
        accessorKey: "item_count",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Item" />,
        cell: ({ row }) => <span className="numeric">{formatNumber(row.original.item_count)}</span>,
        meta: { label: "Item" },
      },
      {
        accessorKey: "total",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Total" />,
        cell: ({ row }) => (
          <span className="numeric font-medium">{formatCurrency(row.original.total)}</span>
        ),
        meta: { label: "Total" },
      },
      {
        id: "handler",
        accessorKey: "handler",
        header: "Kasir",
        cell: ({ row }) => row.original.handler ?? <span className="text-muted-foreground">—</span>,
        enableSorting: false,
        meta: { label: "Kasir" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Aksi</span>,
        cell: ({ row }) => {
          const order = row.original;
          const open = order.status === "baru";
          return (
            <div className="flex items-center justify-end gap-1">
              {open ? (
                <Button size="sm" onClick={() => setDeciding({ order, action: "complete" })}>
                  <CheckIcon aria-hidden />
                  Selesai
                </Button>
              ) : null}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Aksi untuk ${order.number}`}>
                    <MoreHorizontalIcon aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setDetailId(order.id)}>
                    <EyeIcon aria-hidden />
                    Lihat detail
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={route("orders.receipt", order.id)}>
                      <PrinterIcon aria-hidden />
                      Cetak struk
                    </Link>
                  </DropdownMenuItem>
                  {open ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => setDeciding({ order, action: "cancel" })}
                      >
                        <BanIcon aria-hidden />
                        Batalkan
                      </DropdownMenuItem>
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-px text-right" },
      },
    ],
    [],
  );

  const table = useDataTable({
    columns,
    paginated: orders,
    state,
    getRowId: (order) => String(order.id),
  });

  const cancelling = deciding?.action === "cancel";

  return (
    <>
      <Head title="Pesanan" />
      <PageHeader
        title="Pesanan"
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={openCount > 0 ? "default" : "secondary"}>
              {formatNumber(openCount)} menunggu
            </Badge>
            Pesanan dari kiosk. Terima pembayaran, lalu tandai selesai. Diperbarui tiap{" "}
            {POLL_MS / 1000} detik.
          </span>
        }
        actions={
          <Button variant="outline" asChild>
            <Link href={route("kiosk.index")}>
              <MonitorIcon aria-hidden />
              Buka kiosk
            </Link>
          </Button>
        }
      />

      <DataTable
        table={table}
        processing={state.processing}
        caption="Pesanan"
        toolbar={
          <DataTableToolbar
            table={table}
            state={state}
            searchPlaceholder="Cari nomor pesanan…"
            filters={
              <DateRangeFilter label="Tanggal" value={state.dateRange} onChange={state.setDateRange} />
            }
          >
            <DownloadButton
              href={route("orders.export", { format: "xlsx" })}
              params={state.query}
              icon={FileSpreadsheetIcon}
            >
              Excel
            </DownloadButton>
            <DownloadButton
              href={route("orders.export", { format: "pdf" })}
              params={state.query}
              icon={FileTextIcon}
            >
              PDF
            </DownloadButton>
          </DataTableToolbar>
        }
      />

      <OrderDetailDialog
        order={detail}
        onClose={() => setDetailId(null)}
        actions={
          detail ? (
            <>
              <Button variant="outline" asChild>
                <Link href={route("orders.receipt", detail.id)}>
                  <PrinterIcon aria-hidden />
                  Cetak struk
                </Link>
              </Button>
              {detail.status === "baru" ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setDeciding({ order: detail, action: "cancel" })}
                  >
                    <BanIcon aria-hidden />
                    Batalkan
                  </Button>
                  <Button onClick={() => setDeciding({ order: detail, action: "complete" })}>
                    <CheckIcon aria-hidden />
                    Selesai
                  </Button>
                </>
              ) : null}
            </>
          ) : null
        }
      />

      <ConfirmDialog
        open={deciding !== null}
        onOpenChange={(open) => {
          if (!open) setDeciding(null);
        }}
        title={cancelling ? "Batalkan pesanan?" : "Tandai pesanan selesai?"}
        description={
          deciding
            ? cancelling
              ? `Pesanan ${deciding.order.number} dibatalkan dan stoknya dikembalikan. Tidak bisa diurungkan.`
              : `Pastikan pembayaran ${PAYMENT_LABELS[deciding.order.payment_method]} sebesar ${formatCurrency(deciding.order.total)} sudah diterima.`
            : undefined
        }
        confirmLabel={cancelling ? "Batalkan pesanan" : "Selesai"}
        destructive={cancelling}
        onConfirm={async () => {
          if (!deciding) return;
          const name = cancelling ? "orders.cancel" : "orders.complete";
          try {
            await visit(route(name, deciding.order.id), { method: "patch" });
            setDetailId(null);
          } catch (errors) {
            // "Already completed by another cashier": no field to show it on.
            const message = Object.values((errors ?? {}) as Record<string, string>)[0];
            if (message) toast.error(message);
            throw errors;
          }
        }}
      />
    </>
  );
}
