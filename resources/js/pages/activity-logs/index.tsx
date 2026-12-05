import { useMemo } from "react";
import { Head } from "@inertiajs/react";
import type { ColumnDef } from "@tanstack/react-table";

import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/components/data-table/use-data-table";
import { useTableQuery } from "@/components/data-table/use-table-query";
import { DateRangeFilter } from "@/components/date-range-filter";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { activityLabel } from "@/lib/activity";
import { formatDateTime } from "@/lib/utils";
import type { ActivityLogRow, FilterParams, PageProps, PaginatedData } from "@/types";

type Props = PageProps<{
  logs: PaginatedData<ActivityLogRow>;
  filters: FilterParams;
  /** Actions that occur in the log, for the filter. */
  actions: string[];
}>;

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "ya" : "tidak";
  return String(value);
}

/** "nama: Riku → Riku Hanashiro" lines for the attributes that changed. */
function Changes({ properties }: { properties: ActivityLogRow["properties"] }) {
  const changed = Object.keys({ ...properties?.old, ...properties?.new });
  if (changed.length === 0) return null;

  return (
    <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
      {changed.map((key) => (
        <li key={key}>
          <span className="font-medium">{key}</span>: {formatValue(properties?.old?.[key])} →{" "}
          {formatValue(properties?.new?.[key])}
        </li>
      ))}
    </ul>
  );
}

export default function ActivityLogIndex({ logs, filters, actions }: Props) {
  const state = useTableQuery({
    filters,
    filterKeys: ["action"],
    only: ["logs", "filters", "actions"],
    defaultSort: "-created_at",
  });

  const actionOptions = useMemo(
    () => actions.map((action) => ({ value: action, label: activityLabel(action) })),
    [actions],
  );

  const columns = useMemo<ColumnDef<ActivityLogRow>[]>(
    () => [
      {
        accessorKey: "created_at",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Waktu" />,
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{formatDateTime(row.original.created_at)}</span>
        ),
        meta: { label: "Waktu" },
      },
      {
        id: "user",
        header: "Pengguna",
        cell: ({ row }) =>
          row.original.user ? (
            <div className="flex flex-col">
              <span>{row.original.user.name}</span>
              <span className="text-xs text-muted-foreground">@{row.original.user.username}</span>
            </div>
          ) : (
            <span className="text-muted-foreground">Sistem</span>
          ),
        enableSorting: false,
        meta: { label: "Pengguna" },
      },
      {
        accessorKey: "action",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Aksi" />,
        cell: ({ row }) => <Badge variant="outline">{activityLabel(row.original.action)}</Badge>,
        meta: { label: "Aksi", filterOptions: actionOptions },
      },
      {
        accessorKey: "description",
        header: "Keterangan",
        cell: ({ row }) => (
          <div className="min-w-48 whitespace-normal">
            {row.original.description}
            <Changes properties={row.original.properties} />
          </div>
        ),
        enableSorting: false,
        enableHiding: false,
        meta: { label: "Keterangan" },
      },
      {
        accessorKey: "ip_address",
        header: "Alamat IP",
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.ip_address ?? "-"}</span>
        ),
        enableSorting: false,
        meta: { label: "Alamat IP" },
      },
    ],
    [actionOptions],
  );

  const table = useDataTable({
    columns,
    paginated: logs,
    state,
    getRowId: (log) => String(log.id),
  });

  return (
    <>
      <Head title="Log aktivitas" />
      <PageHeader
        title="Log aktivitas"
        description="Jejak masuk, keluar, dan perubahan data. Hanya dapat dibaca."
      />
      <DataTable
        table={table}
        processing={state.processing}
        caption="Log aktivitas"
        toolbar={
          <DataTableToolbar
            table={table}
            state={state}
            searchPlaceholder="Cari keterangan atau pengguna…"
            filters={<DateRangeFilter value={state.dateRange} onChange={state.setDateRange} />}
          />
        }
      />
    </>
  );
}
