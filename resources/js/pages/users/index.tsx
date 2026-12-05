import { useMemo, useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  FileSpreadsheetIcon,
  FileTextIcon,
  KeyRoundIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  PowerOffIcon,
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
import { ResetPasswordDialog } from "@/components/users/reset-password-dialog";
import { ROLE_LABELS, ROLE_OPTIONS } from "@/lib/roles";
import { formatDateTime } from "@/lib/utils";
import { visit } from "@/lib/visit";
import type { FilterParams, PageProps, PaginatedData, UserRow } from "@/types";

type Props = PageProps<{ users: PaginatedData<UserRow>; filters: FilterParams }>;

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
] as const;

/**
 * The reference list page: copy it for a new module. Search, filters, date range,
 * sorting and paging live in the URL (useTableQuery) and are applied by the server
 * (UserQueryService); the export buttons send the same query.
 */
export default function UserIndex({ users, filters }: Props) {
  const currentUserId = usePage().props.auth.user?.id;
  const [resetting, setResetting] = useState<UserRow | null>(null);
  const [toggling, setToggling] = useState<UserRow | null>(null);

  const state = useTableQuery({
    filters,
    filterKeys: ["role", "status"],
    only: ["users", "filters"],
    defaultSort: "name",
  });

  const columns = useMemo<ColumnDef<UserRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Nama" />,
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium">{row.original.name}</span>
            <span className="text-xs text-muted-foreground">@{row.original.username}</span>
          </div>
        ),
        enableHiding: false,
        meta: { label: "Nama" },
      },
      {
        accessorKey: "role",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Peran" />,
        cell: ({ row }) => (
          <Badge variant={row.original.role === "admin" ? "default" : "outline"}>
            {ROLE_LABELS[row.original.role]}
          </Badge>
        ),
        meta: { label: "Peran", filterOptions: ROLE_OPTIONS },
      },
      {
        id: "status",
        accessorFn: (user) => (user.is_active ? "active" : "inactive"),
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
        accessorKey: "last_login_at",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Login terakhir" />,
        cell: ({ row }) =>
          row.original.last_login_at ? (
            formatDateTime(row.original.last_login_at)
          ) : (
            <span className="text-muted-foreground">Belum pernah</span>
          ),
        meta: { label: "Login terakhir" },
      },
      {
        accessorKey: "created_at",
        header: ({ column }) => <DataTableColumnHeader column={column} title="Dibuat" />,
        cell: ({ row }) => formatDateTime(row.original.created_at),
        meta: { label: "Dibuat" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Aksi</span>,
        cell: ({ row }) => {
          const user = row.original;
          const isSelf = user.id === currentUserId;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Aksi untuk ${user.name}`}>
                  <MoreHorizontalIcon aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => router.visit(route("users.edit", user.id))}>
                  <PencilIcon aria-hidden />
                  Ubah
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setResetting(user)}>
                  <KeyRoundIcon aria-hidden />
                  Atur ulang kata sandi
                </DropdownMenuItem>
                {isSelf ? null : (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant={user.is_active ? "destructive" : "default"}
                      onSelect={() => setToggling(user)}
                    >
                      {user.is_active ? <PowerOffIcon aria-hidden /> : <PowerIcon aria-hidden />}
                      {user.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [currentUserId],
  );

  const table = useDataTable({
    columns,
    paginated: users,
    state,
    getRowId: (user) => String(user.id),
  });

  return (
    <>
      <Head title="Pengguna" />
      <PageHeader
        title="Pengguna"
        description="Akun yang dapat masuk ke aplikasi. Akun tidak dihapus, cukup dinonaktifkan."
        actions={
          <Button asChild>
            <Link href={route("users.create")}>
              <PlusIcon aria-hidden />
              Tambah pengguna
            </Link>
          </Button>
        }
      />

      <DataTable
        table={table}
        processing={state.processing}
        caption="Pengguna"
        toolbar={
          <DataTableToolbar
            table={table}
            state={state}
            searchPlaceholder="Cari nama atau username…"
            filters={
              <DateRangeFilter
                label="Tanggal dibuat"
                value={state.dateRange}
                onChange={state.setDateRange}
              />
            }
          >
            <DownloadButton
              href={route("users.export", { format: "xlsx" })}
              params={state.query}
              icon={FileSpreadsheetIcon}
            >
              Excel
            </DownloadButton>
            <DownloadButton
              href={route("users.export", { format: "pdf" })}
              params={state.query}
              icon={FileTextIcon}
            >
              PDF
            </DownloadButton>
          </DataTableToolbar>
        }
      />

      <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />

      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(open) => {
          if (!open) setToggling(null);
        }}
        title={toggling?.is_active ? "Nonaktifkan pengguna?" : "Aktifkan pengguna?"}
        description={
          toggling?.is_active
            ? `@${toggling.username} tidak dapat masuk lagi dan langsung dikeluarkan dari semua perangkat. Riwayatnya tetap tersimpan.`
            : `@${toggling?.username ?? ""} dapat masuk kembali dengan kata sandi terakhirnya.`
        }
        confirmLabel={toggling?.is_active ? "Nonaktifkan" : "Aktifkan"}
        destructive={toggling?.is_active ?? false}
        onConfirm={async () => {
          if (!toggling) return;
          try {
            await visit(route("users.toggle-active", toggling.id), { method: "patch" });
          } catch (errors) {
            // Validation errors (e.g. "can't deactivate yourself") have no field to show
            // on, so they become a toast; the dialog stays open.
            const message = Object.values((errors ?? {}) as Record<string, string>)[0];
            if (message) toast.error(message);
            throw errors;
          }
        }}
      />
    </>
  );
}
