import { useEffect, useMemo, useRef, useState } from "react";
import { Head, Link } from "@inertiajs/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  BanIcon,
  CheckIcon,
  EyeIcon,
  BellIcon,
  BellOffIcon,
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
import { ExportButtons } from "@/components/export-buttons";
import { CompleteOrderDialog } from "@/components/orders/complete-order-dialog";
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
import { usePersistedState } from "@/hooks/use-persisted-state";
import { usePolling } from "@/hooks/use-polling";
import {
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  PAYMENT_LABELS,
  PAYMENT_OPTIONS,
} from "@/lib/orders";
import { playChime } from "@/lib/sound";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";
import { visit } from "@/lib/visit";
import type { FilterParams, OrderRow, PageProps, PaginatedData } from "@/types";

type Props = PageProps<{
  orders: PaginatedData<OrderRow>;
  filters: FilterParams;
  openCount: number;
  /** Highest order id: grows when a kiosk order arrives. */
  latestOrderId: number;
}>;


const POLL_MS = 5_000;

/**
 * The cashier's queue. New kiosk orders appear by polling (no WebSocket on shared hosting);
 * the cashier takes the payment, then marks the order "Selesai", or cancels it and the stock
 * goes back.
 */
export default function OrderIndex({ orders, filters, openCount, latestOrderId }: Props) {
  const [detailId, setDetailId] = useState<number | null>(null);
  const [completing, setCompleting] = useState<OrderRow | null>(null);
  const [cancelling, setCancelling] = useState<OrderRow | null>(null);
  const [sound, setSound] = usePersistedState<boolean>("orders-sound", true);
  // Looked up by id, so the open dialog shows the polled, current state of the order.
  const detail = orders.data.find((order) => order.id === detailId) ?? null;

  const state = useTableQuery({
    filters,
    filterKeys: ["status", "payment_method"],
    only: ["orders", "filters", "openCount", "latestOrderId"],
    defaultSort: "-created_at",
  });
  usePolling({
    only: ["orders", "openCount", "latestOrderId"],
    intervalMs: POLL_MS,
    enabled: !state.processing,
  });

  // A new kiosk order since the last poll: chime and say so, whatever page or filter is shown.
  const seenOrderId = useRef(latestOrderId);
  useEffect(() => {
    if (latestOrderId <= seenOrderId.current) return;
    seenOrderId.current = latestOrderId;
    if (sound) playChime();
    toast.info("Pesanan baru masuk dari kiosk.", { id: "new-order" });
  }, [latestOrderId, sound]);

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
                <Button size="sm" onClick={() => setCompleting(order)}>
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
                        onSelect={() => setCancelling(order)}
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

  return (
    <>
      {/* The count in the tab title shows from other tabs too. */}
      <Head title={openCount > 0 ? `(${openCount}) Pesanan` : "Pesanan"} />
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
          <>
            <Button
              variant="outline"
              size="icon"
              aria-pressed={sound}
              aria-label={sound ? "Matikan bunyi pesanan baru" : "Nyalakan bunyi pesanan baru"}
              onClick={() => {
                setSound(!sound);
                if (!sound) playChime();
              }}
            >
              {sound ? <BellIcon aria-hidden /> : <BellOffIcon aria-hidden />}
            </Button>
            <Button variant="outline" asChild>
              <Link href={route("kiosk.index")}>
                <MonitorIcon aria-hidden />
                Buka kiosk
              </Link>
            </Button>
          </>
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
            <ExportButtons routeName="orders.export" params={state.query} />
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
                  <Button variant="outline" onClick={() => setCancelling(detail)}>
                    <BanIcon aria-hidden />
                    Batalkan
                  </Button>
                  <Button onClick={() => setCompleting(detail)}>
                    <CheckIcon aria-hidden />
                    Selesai
                  </Button>
                </>
              ) : null}
            </>
          ) : null
        }
      />

      <CompleteOrderDialog
        order={completing}
        onClose={() => setCompleting(null)}
        onCompleted={() => setDetailId(null)}
      />

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => {
          if (!open) setCancelling(null);
        }}
        title="Batalkan pesanan?"
        description={
          cancelling
            ? `Pesanan ${cancelling.number} dibatalkan dan stoknya dikembalikan. Tidak bisa diurungkan.`
            : undefined
        }
        confirmLabel="Batalkan pesanan"
        destructive
        onConfirm={async () => {
          if (!cancelling) return;
          try {
            await visit(route("orders.cancel", cancelling.id), { method: "patch" });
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
