import { useEffect } from "react";
import { Link } from "@inertiajs/react";
import { CircleCheckIcon, PrinterIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PAYMENT_LABELS } from "@/lib/orders";
import { formatCurrency } from "@/lib/utils";
import type { PlacedOrder } from "@/types";

/** Closes by itself, so the next customer finds an empty kiosk. */
const AUTO_CLOSE_MS = 20_000;

/** After checkout: the number to show at the cashier, the amount and how to pay. */
export function OrderPlacedDialog({
  order,
  expireMinutes,
  onClose,
}: {
  order: PlacedOrder | null;
  /** Shown as the deadline to pay; 0 hides it. */
  expireMinutes: number;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!order) return;
    const timer = window.setTimeout(onClose, AUTO_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [order, onClose]);

  return (
    <Dialog
      open={order !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {order ? (
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="items-center text-center">
            <CircleCheckIcon aria-hidden className="size-12 text-success" />
            <DialogTitle className="text-xl">Pesanan diterima</DialogTitle>
            <DialogDescription>
              Tunjukkan nomor ini ke kasir dan bayar dengan {PAYMENT_LABELS[order.payment_method]}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center gap-1 rounded-xl border bg-muted/40 py-6">
            <span className="text-sm text-muted-foreground">Nomor pesanan</span>
            <span className="font-mono text-4xl font-semibold tracking-tight">
              {/* The day's sequence is what gets called out; the date stays small. */}
              <span className="text-xl text-muted-foreground">{order.number.slice(0, 9)}</span>
              {order.number.slice(9)}
            </span>
            <span className="numeric mt-2 text-lg font-semibold">{formatCurrency(order.total)}</span>
          </div>
          {expireMinutes > 0 ? (
            <p className="text-center text-sm text-muted-foreground">
              Bayar dalam {expireMinutes} menit. Setelah itu pesanan dibatalkan otomatis.
            </p>
          ) : null}

          <DialogFooter className="gap-2 sm:justify-center">
            <Button variant="outline" size="lg" className="touch-target" asChild>
              <Link href={order.receipt_url}>
                <PrinterIcon aria-hidden />
                Cetak struk
              </Link>
            </Button>
            <Button size="lg" className="touch-target" onClick={onClose}>
              Pesanan baru
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
