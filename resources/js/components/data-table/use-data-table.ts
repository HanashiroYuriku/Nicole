import { useEffect, useMemo, useState } from "react";
import {
  functionalUpdate,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type Table,
  type VisibilityState,
} from "@tanstack/react-table";

import type { DataTableState } from "@/components/data-table/use-table-query";
import type { PaginatedData } from "@/types";
import "@/components/data-table/types";

export interface UseDataTableOptions<TData> {
  columns: ColumnDef<TData>[];
  /** The page's paginator prop, straight from `->paginate()`. */
  paginated: PaginatedData<TData>;
  /** List state from `useTableQuery`. */
  state: DataTableState;
  /** Stable row id (usually the entity id), so selection survives reloads. */
  getRowId: (row: TData) => string;
  enableRowSelection?: boolean;
  initialColumnVisibility?: VisibilityState;
}

/**
 * A TanStack table wired for server-side data: paging, sorting and filtering happen in the
 * Laravel query (`manual*`), and their state lives in the URL via `useTableQuery`. Column
 * visibility and row selection are local. Selection is cleared whenever the visible rows
 * change (page, sort, search, filters), so bulk actions only act on rows the user can see.
 */
export function useDataTable<TData>({
  columns,
  paginated,
  state,
  getRowId,
  enableRowSelection = false,
  initialColumnVisibility = {},
}: UseDataTableOptions<TData>): Table<TData> {
  const [columnVisibility, setColumnVisibility] = useState(initialColumnVisibility);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // Reset selection when the result set changes. Adjusting state during render (instead
  // of in an effect) avoids rendering the stale selection first.
  const viewKey = JSON.stringify(state.query);
  const [selectionViewKey, setSelectionViewKey] = useState(viewKey);
  if (selectionViewKey !== viewKey) {
    setSelectionViewKey(viewKey);
    setRowSelection({});
  }

  const rowCount = paginated.total;
  const pagination = useMemo<PaginationState>(
    () => ({ pageIndex: state.page - 1, pageSize: state.pageSize }),
    [state.page, state.pageSize],
  );
  const sorting = state.sort satisfies SortingState;
  const columnFilters = useMemo<ColumnFiltersState>(
    () => Object.entries(state.filters).map(([id, value]) => ({ id, value })),
    [state.filters],
  );

  // A page past the end (rows were deleted, or a stale bookmark): go to the last page.
  const { page, setPage } = state;
  const lastPage = paginated.last_page;
  useEffect(() => {
    if (rowCount > 0 && page > lastPage) setPage(lastPage);
  }, [page, lastPage, rowCount, setPage]);

  // TanStack Table v8 returns a mutable instance; that is expected here.
  return useReactTable({
    data: paginated.data,
    columns,
    getRowId,
    rowCount,
    state: { pagination, sorting, columnFilters, columnVisibility, rowSelection },
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    enableRowSelection,
    enableSortingRemoval: true,
    enableMultiSort: false,
    onPaginationChange: (updater) => {
      const next = functionalUpdate(updater, pagination);
      if (next.pageSize !== pagination.pageSize) state.setPageSize(next.pageSize);
      else state.setPage(next.pageIndex + 1);
    },
    onSortingChange: (updater) => state.setSort(functionalUpdate(updater, sorting)),
    onColumnFiltersChange: (updater) => {
      const next = functionalUpdate(updater, columnFilters);
      const changed = [...columnFilters, ...next]
        .map((filter) => filter.id)
        .find((id) => {
          const before = columnFilters.find((filter) => filter.id === id)?.value;
          const after = next.find((filter) => filter.id === id)?.value;
          return JSON.stringify(before) !== JSON.stringify(after);
        });
      if (changed === undefined) return;
      const value = next.find((filter) => filter.id === changed)?.value;
      state.setFilter(changed, Array.isArray(value) ? value.map(String) : []);
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
  });
}
