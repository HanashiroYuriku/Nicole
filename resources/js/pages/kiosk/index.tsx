import { Head, Link } from "@inertiajs/react";
import { ReceiptTextIcon, RefreshCwIcon, ShieldCheckIcon } from "lucide-react";
import { route } from "ziggy-js";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePolling } from "@/hooks/use-polling";
import { formatDate } from "@/lib/utils";
import type { PageProps } from "@/types";

const POLL_MS = 10_000;

/**
 * Demo of the kiosk shell: `serverTime` comes back from the server every 10 seconds through
 * usePolling (a partial reload of that one prop), paused while the tab is hidden. A queue
 * board or an order status screen refreshes its data the same way.
 */
export default function KioskIndex({ serverTime }: PageProps<{ serverTime: string }>) {
  const { refresh } = usePolling({ only: ["serverTime"], intervalMs: POLL_MS });

  return (
    <>
      <Head title="Kiosk" />
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Mode Kiosk</h1>
          <p className="text-muted-foreground">
            Tata letak layar penuh tanpa sidebar, dengan target sentuh yang lebih besar.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Data dari server (polling)</CardTitle>
              <CardDescription>
                Diperbarui tiap {POLL_MS / 1000} detik, berhenti saat tab tidak aktif.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-5xl font-semibold tracking-tight tabular-nums" aria-live="polite">
                {formatDate(serverTime, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatDate(serverTime, { dateStyle: "full" })}
              </p>
              <Button variant="outline" size="lg" className="touch-target self-start" onClick={refresh}>
                <RefreshCwIcon aria-hidden />
                Perbarui sekarang
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Struk thermal</CardTitle>
              <CardDescription>Contoh struk 58 mm / 80 mm untuk printer USB atau Bluetooth.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild size="lg" className="touch-target">
                <Link href={route("kiosk.receipt.demo")}>
                  <ReceiptTextIcon aria-hidden />
                  Buka contoh struk
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="flex-row items-center gap-3">
              <ShieldCheckIcon aria-hidden className="size-5 text-success" />
              <div>
                <CardTitle>Sesi selalu segar</CardTitle>
                <CardDescription>
                  Layout ini memanggil /keep-alive tiap 30 menit, jadi layar yang dibiarkan berjam-jam
                  tidak akan terkena error 419 saat dipakai lagi.
                </CardDescription>
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>
    </>
  );
}
