import { Head, Link } from "@inertiajs/react";
import {
  BanknoteIcon,
  CircleCheckIcon,
  ClockIcon,
  CogIcon,
  DatabaseIcon,
  ReceiptTextIcon,
  ServerIcon,
  TriangleExclamationPointIcon,
} from "lucide-react";
import { route } from "ziggy-js";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePolling } from "@/hooks/use-polling";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { PageProps } from "@/types";

interface Today {
  sales_total: number;
  sales_count: number;
  open_count: number;
}

interface SystemInfo {
  php: string;
  laravel: string;
  environment: string;
  debug: boolean;
  timezone: string;
  session_driver: string;
  cache_store: string;
  queue_connection: string;
  media_serve_mode: string;
  force_https: boolean;
}

interface Check {
  label: string;
  ok: boolean;
  hint: string;
}

function deploymentChecks(system: SystemInfo, isHttps: boolean): Check[] {
  const production = system.environment === "production";
  return [
    {
      label: "APP_DEBUG mati di production",
      ok: !production || !system.debug,
      hint: "APP_DEBUG=true di production menampilkan detail teknis (stack trace, query) ke pengunjung.",
    },
    {
      label: "Halaman dibuka lewat HTTPS",
      ok: !production || isHttps,
      hint: "Aktifkan SSL (AutoSSL cPanel) dan FORCE_HTTPS=true.",
    },
    {
      label: "Tanpa Redis",
      ok: ![system.session_driver, system.cache_store, system.queue_connection].includes("redis"),
      hint: "Shared hosting biasanya tanpa Redis: gunakan database atau file.",
    },
  ];
}

export default function Dashboard({ system, today }: PageProps<{ system: SystemInfo; today: Today }>) {
  const checks = deploymentChecks(system, window.location.protocol === "https:");
  usePolling({ only: ["today"], intervalMs: 30_000 });

  return (
    <>
      <Head title="Dasbor" />
      <PageHeader
        title="Dasbor"
        description="Penjualan hari ini dan status instalasi. Sesuaikan per proyek."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Penjualan hari ini"
          value={<span className="numeric">{formatCurrency(today.sales_total)}</span>}
          icon={BanknoteIcon}
          description="Dari pesanan yang sudah selesai"
        />
        <StatCard
          label="Pesanan selesai"
          value={<span className="numeric">{formatNumber(today.sales_count)}</span>}
          icon={ReceiptTextIcon}
          description="Hari ini"
        />
        <StatCard
          label="Menunggu pembayaran"
          value={<span className="numeric">{formatNumber(today.open_count)}</span>}
          icon={ClockIcon}
          description={
            <Link href={route("orders.index", { status: "baru" })} className="underline-offset-4 hover:underline">
              Buka antrean pesanan
            </Link>
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="PHP"
          value={system.php}
          icon={ServerIcon}
          description={`Laravel ${system.laravel}`}
        />
        <StatCard
          label="Lingkungan"
          value={<span className="capitalize">{system.environment}</span>}
          icon={CogIcon}
          description={system.debug ? "Mode debug aktif" : "Mode debug mati"}
        />
        <StatCard
          label="Session · Cache · Queue"
          value={system.session_driver}
          icon={DatabaseIcon}
          description={`${system.cache_store} · ${system.queue_connection}`}
        />
        <StatCard
          label="Zona waktu"
          value={system.timezone}
          icon={CogIcon}
          description={`File upload: ${system.media_serve_mode} · HTTPS ${system.force_https ? "dipaksa" : "tidak dipaksa"}`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pemeriksaan deploy</CardTitle>
          <CardDescription>Cek cepat setelah mengunggah ke cPanel.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {checks.map((check) => (
              <li key={check.label} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                {check.ok ? (
                  <CircleCheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                ) : (
                  <TriangleExclamationPointIcon
                    aria-hidden
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{check.label}</p>
                  {check.ok ? null : <p className="text-sm text-muted-foreground">{check.hint}</p>}
                </div>
                <Badge variant={check.ok ? "secondary" : "destructive"}>
                  {check.ok ? "OK" : "Perlu tindakan"}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
