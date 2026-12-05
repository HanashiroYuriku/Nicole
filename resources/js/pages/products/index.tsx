import { useMemo, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  EyeIcon,
  EyeOffIcon,
  ImageIcon,
  MoreHorizontalIcon,
  PackagePlusIcon,
  PencilIcon,
  PlusIcon,
} from "lucide-react";
import { route } from "ziggy-js";

import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/components/data-table/use-data-table";
import { useTableQuery } from "@/components/data-table/use-table-query";
import { DateRangeFilter } from "@/components/date-range-filter";
import { ExportButtons } from "@/components/export-buttons";
import { AdjustStockDialog } from "@/components/products/adjust-stock-dialog";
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
import { CATEGORY_LABELS, CATEGORY_OPTIONS } from "@/lib/orders";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";
import { visit } from "@/lib/visit";
import type { FilterParams, PageProps, PaginatedData, ProductRow } from "@/types";

type Props = PageProps<{
  products: PaginatedData<ProductRow>;
  filters: FilterParams;
  lowStock: number;
}>;

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
] as const;

const STOCK_OPTIONS = [
  { value: "out", label: "Habis" },
  { value: "low", label: "Menipis" },
  { value: "untracked", label: "Tidak dihitung" },
] as const;

/** The kiosk's catalog. Same pattern as pages/users/index.tsx. */
export default function ProductIndex({ products, filters, lowStock }: Props) {
  const [toggling, setToggling] = useState<ProductRow | null>(null);
  const [adjusting, setAdjusting] = useState<ProductRow | null>(null);

  const state = useTableQuery({
    filters,
    filterKeys: ["category", "status", "stock"],
    only: ["products", "filters"],
    defaultSort: "name",
  });

  const columns = useMemo<ColumnDef<ProductRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Produk" />,
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
              {row.original.image_url ? (
                <img src={row.original.image_url} alt="" className="size-full object-cover" loading="lazy" />
              ) : (
                <ImageIcon aria-hidden className="size-4 text-muted-foreground" />
              )}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="font-medium">{row.original.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{row.original.sku}</span>
            </div>
          </div>
        ),
        enableHiding: false,
        meta: { label: "Produk" },
      },
      {
        accessorKey: "category",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Kategori" />,
        cell: ({ row }) => <Badge variant="outline">{CATEGORY_LABELS[row.original.category]}</Badge>,
        meta: { label: "Kategori", filterOptions: CATEGORY_OPTIONS },
      },
      {
        accessorKey: "price",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Harga" />,
        cell: ({ row }) => <span className="numeric">{formatCurrency(row.original.price)}</span>,
        meta: { label: "Harga", className: "text-right" },
      },
      {
        id: "stock",
        accessorKey: "stock",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Stok" />,
        cell: ({ row }) => {
          const stock = row.original.stock;
          if (stock === null) return <span className="text-muted-foreground">Tidak dihitung</span>;
          if (stock === 0) return <Badge variant="destructive">Habis</Badge>;
          return (
            <span className="flex items-center gap-2">
              <span className="numeric">{formatNumber(stock)}</span>
              {stock <= lowStock ? (
                <Badge variant="outline" className="border-warning">
                  Menipis
                </Badge>
              ) : null}
            </span>
          );
        },
        meta: { label: "Stok", filterOptions: STOCK_OPTIONS },
      },
      {
        id: "status",
        accessorFn: (product) => (product.is_active ? "active" : "inactive"),
        header: "Status",
        cell: ({ row }) => (
          <Badge variant={row.original.is_active ? "secondary" : "destructive"}>
            {row.original.is_active ? "Aktif" : "Nonaktif"}
          </Badge>
        ),
        enableSorting: false,
        meta: { label: "Status", filterOptions: STATUS_OPTIONS },
      },
      {
        accessorKey: "updated_at",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Diubah" />,
        cell: ({ row }) => formatDateTime(row.original.updated_at),
        meta: { label: "Diubah" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Aksi</span>,
        cell: ({ row }) => {
          const product = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Aksi untuk ${product.name}`}>
                  <MoreHorizontalIcon aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => router.visit(route("products.edit", product.id))}>
                  <PencilIcon aria-hidden />
                  Ubah
                </DropdownMenuItem>
                {product.stock !== null ? (
                  <DropdownMenuItem onSelect={() => setAdjusting(product)}>
                    <PackagePlusIcon aria-hidden />
                    Sesuaikan stok
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant={product.is_active ? "destructive" : "default"}
                  onSelect={() => setToggling(product)}
                >
                  {product.is_active ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
                  {product.is_active ? "Sembunyikan dari kiosk" : "Tampilkan di kiosk"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [lowStock],
  );

  const table = useDataTable({
    columns,
    paginated: products,
    state,
    getRowId: (product) => String(product.id),
  });

  return (
    <>
      <Head title="Produk" />
      <PageHeader
        title="Produk"
        description="Katalog yang dijual di kiosk. Produk tidak dihapus, cukup disembunyikan."
        actions={
          <Button asChild>
            <Link href={route("products.create")}>
              <PlusIcon aria-hidden />
              Tambah produk
            </Link>
          </Button>
        }
      />

      <DataTable
        table={table}
        processing={state.processing}
        caption="Produk"
        toolbar={
          <DataTableToolbar
            table={table}
            state={state}
            searchPlaceholder="Cari nama atau SKU…"
            filters={
              <DateRangeFilter
                label="Tanggal diubah"
                value={state.dateRange}
                onChange={state.setDateRange}
              />
            }
          >
            <ExportButtons routeName="products.export" params={state.query} />
          </DataTableToolbar>
        }
      />

      <AdjustStockDialog product={adjusting} onClose={() => setAdjusting(null)} />

      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(open) => {
          if (!open) setToggling(null);
        }}
        title={toggling?.is_active ? "Sembunyikan dari kiosk?" : "Tampilkan di kiosk?"}
        description={
          toggling?.is_active
            ? `${toggling.name} tidak bisa dipesan lagi. Pesanan lama tetap tersimpan.`
            : `${toggling?.name ?? ""} bisa dipesan lagi di kiosk.`
        }
        confirmLabel={toggling?.is_active ? "Sembunyikan" : "Tampilkan"}
        destructive={toggling?.is_active ?? false}
        onConfirm={() =>
          toggling ? visit(route("products.toggle-active", toggling.id), { method: "patch" }) : undefined
        }
      />
    </>
  );
}
