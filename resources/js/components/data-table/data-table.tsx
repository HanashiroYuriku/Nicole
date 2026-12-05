import type { ReactNode } from "react";
import { flexRender, type Table as TanstackTable } from "@tanstack/react-table";
import { SearchXIcon } from "lucide-react";

import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface DataTableProps<TData> {
  table: TanstackTable<TData>;
  /** New rows are loading (`state.processing`): the current rows dim until they arrive. */
  processing?: boolean;
  /** Shown when the list is empty. Defaults to a generic "No results". */
  emptyState?: ReactNode;
  /** Usually `<DataTableToolbar>`. */
  toolbar?: ReactNode;
  /** Usually `<DataTableActionBar>`. */
  actionBar?: ReactNode;
  pageSizeOptions?: readonly number[];
  /** Accessible name for the table, e.g. "Pengguna". */
  caption?: string;
  /** Row density for this table; otherwise inherited from the nearest `data-density`. */
  density?: "compact" | "comfortable";
  className?: string;
}

/**
 * Renders a table built with `useDataTable`: header, body (with the empty state),
 * pagination, and the toolbar and action bar slots. The rows come from the page's props,
 * so there is no client-side loading or error state: Inertia shows the progress bar and
 * the server handles errors.
 */
export function DataTable<TData>({
  table,
  processing = false,
  emptyState,
  toolbar,
  actionBar,
  pageSizeOptions,
  caption,
  density,
  className,
}: DataTableProps<TData>) {
  const columns = table.getVisibleLeafColumns();
  const rows = table.getRowModel().rows;

  return (
    <div className={cn("flex flex-col gap-3", className)} data-density={density}>
      {toolbar}
      <div
        className={cn(
          "overflow-hidden rounded-lg border transition-opacity",
          processing && "opacity-60",
        )}
        aria-busy={processing || undefined}
      >
        <Table aria-label={caption}>
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className={header.column.columnDef.meta?.className}
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="whitespace-normal">
                  {emptyState ?? (
                    <EmptyState
                      icon={SearchXIcon}
                      title="Tidak ada hasil"
                      description="Tidak ada yang cocok dengan pencarian dan filter saat ini."
                    />
                  )}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() ? "selected" : undefined}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className={cell.column.columnDef.meta?.className}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} pageSizeOptions={pageSizeOptions} />
      {actionBar}
    </div>
  );
}
