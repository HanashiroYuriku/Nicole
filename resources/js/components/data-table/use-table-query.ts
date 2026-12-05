import { useCallback, useMemo, useState } from "react";
import { router } from "@inertiajs/react";

import type { FilterParams } from "@/types";

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export interface SortParam {
  /** Column id the backend sorts by. */
  id: string;
  desc: boolean;
}

export interface DateRange {
  /** Inclusive, `YYYY-MM-DD`. */
  from?: string;
  to?: string;
}

/** "-created_at" ⇄ [{ id: "created_at", desc: true }]. One sort column (what most lists need). */
export function parseSort(value: string | undefined): SortParam[] {
  if (!value) return [];
  const desc = value.startsWith("-");
  const id = desc ? value.slice(1) : value;
  return id ? [{ id, desc }] : [];
}

export function serializeSort(sort: readonly SortParam[]): string | undefined {
  const first = sort[0];
  return first ? `${first.desc ? "-" : ""}${first.id}` : undefined;
}

function splitValues(value: string | number | undefined): string[] {
  if (value === undefined || value === "") return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export interface UseTableQueryOptions {
  /**
   * The list's current query as the server read it: pass the page's `filters` prop
   * (echoed by the controller). It is the source of truth, so the table always shows what
   * the server actually applied.
   */
  filters: FilterParams;
  /** Keys of multi-select filters (comma-separated in the URL), e.g. ["role", "status"]. */
  filterKeys?: readonly string[];
  /** Props to reload on every change, e.g. ["users", "filters"]. Default: the whole page. */
  only?: string[];
  defaultSort?: string;
  defaultPageSize?: number;
  /** Path to send the query to. Default: the current page. */
  url?: string;
}

export interface DataTableState {
  /** 1-based. */
  page: number;
  pageSize: number;
  sort: SortParam[];
  search: string;
  filters: Record<string, string[]>;
  dateRange: DateRange;
  /** True when a search, filter or date range narrows the list (not sorting or paging). */
  isFiltered: boolean;
  /** A request for new rows is running. */
  processing: boolean;
  /** The active query as URL params, e.g. for <DownloadButton params={state.query}>. */
  query: FilterParams;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  setSort: (sort: SortParam[]) => void;
  setSearch: (search: string) => void;
  setFilter: (key: string, values: string[]) => void;
  setDateRange: (range: DateRange) => void;
  /** Clears search, filters and date range; keeps sort and page size. */
  resetFilters: () => void;
}

/**
 * Server-side list state for Inertia: search, filters, date range, sort and page live in the
 * URL (bookmarkable, back-button friendly) and every change is a partial reload:
 *
 *   /users?q=budi&role=admin,kasir&date_from=2026-01-01&sort=-created_at&page=2
 *
 * Changing the search, a filter, the date range, the sort or the page size goes back to
 * page 1. Defaults are left out of the URL.
 */
export function useTableQuery({
  filters: serverFilters,
  filterKeys = [],
  only,
  defaultSort,
  defaultPageSize = DEFAULT_PAGE_SIZE,
  url,
}: UseTableQueryOptions): DataTableState {
  const [processing, setProcessing] = useState(false);

  const filterKeyList = filterKeys.join(",");
  const onlyKey = only?.join(",");

  const page = Math.max(1, Number(serverFilters.page ?? 1) || 1);
  const pageSize = Math.max(1, Number(serverFilters.per_page ?? defaultPageSize) || defaultPageSize);
  const sortValue = typeof serverFilters.sort === "string" ? serverFilters.sort : defaultSort;
  const search = typeof serverFilters.q === "string" ? serverFilters.q : "";
  const dateFrom = typeof serverFilters.date_from === "string" ? serverFilters.date_from : undefined;
  const dateTo = typeof serverFilters.date_to === "string" ? serverFilters.date_to : undefined;

  const sort = useMemo(() => parseSort(sortValue), [sortValue]);
  const dateRange = useMemo<DateRange>(() => ({ from: dateFrom, to: dateTo }), [dateFrom, dateTo]);

  const filters = useMemo(() => {
    const result: Record<string, string[]> = {};
    for (const key of filterKeyList.split(",").filter(Boolean)) {
      const values = splitValues(serverFilters[key]);
      if (values.length > 0) result[key] = values;
    }
    return result;
  }, [filterKeyList, serverFilters]);

  /** The full query for the current state, minus defaults and empty values. */
  const query = useMemo<FilterParams>(() => {
    const result: FilterParams = {};
    if (search) result.q = search;
    for (const [key, values] of Object.entries(filters)) result[key] = values.join(",");
    if (dateRange.from) result.date_from = dateRange.from;
    if (dateRange.to) result.date_to = dateRange.to;
    if (sortValue && sortValue !== defaultSort) result.sort = sortValue;
    if (pageSize !== defaultPageSize) result.per_page = pageSize;
    if (page > 1) result.page = page;
    return result;
  }, [search, filters, dateRange, sortValue, defaultSort, pageSize, defaultPageSize, page]);

  const navigate = useCallback(
    (changes: Partial<FilterParams>, { keepPage = false } = {}) => {
      const next: FilterParams = { ...query, ...changes };
      if (!keepPage) delete next.page;
      // Drop empty and default values so the URL stays short.
      for (const [key, value] of Object.entries(next)) {
        if (value === undefined || value === "" || value === null) delete next[key];
      }
      if (next.sort === defaultSort) delete next.sort;
      if (Number(next.per_page) === defaultPageSize) delete next.per_page;
      if (Number(next.page) <= 1) delete next.page;

      router.get(url ?? window.location.pathname, next, {
        preserveState: true,
        preserveScroll: true,
        replace: true,
        only: onlyKey ? onlyKey.split(",") : undefined,
        onStart: () => setProcessing(true),
        onFinish: () => setProcessing(false),
      });
    },
    [query, defaultSort, defaultPageSize, onlyKey, url],
  );

  return {
    page,
    pageSize,
    sort,
    search,
    filters,
    dateRange,
    isFiltered:
      search.length > 0 || Object.keys(filters).length > 0 || Boolean(dateRange.from || dateRange.to),
    processing,
    query,
    setPage: (next) => navigate({ page: next }, { keepPage: true }),
    setPageSize: (next) => navigate({ per_page: next }),
    setSort: (next) => navigate({ sort: serializeSort(next) ?? "" }),
    setSearch: (next) => navigate({ q: next.trim() }),
    setFilter: (key, values) => navigate({ [key]: values.join(",") }),
    setDateRange: (range) => navigate({ date_from: range.from ?? "", date_to: range.to ?? "" }),
    resetFilters: () => {
      const cleared: Partial<FilterParams> = { q: "", date_from: "", date_to: "" };
      for (const key of Object.keys(filters)) cleared[key] = "";
      navigate(cleared);
    },
  };
}
