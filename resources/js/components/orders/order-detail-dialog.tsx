import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  formatTaxRate,
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABELS,
  PAYMENT_LABELS,
} from "@/lib/orders";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";
import type { OrderRow } from "@/types";

interface OrderDetailDialogProps {
  order: OrderRow | null;
  onClose: () => void;
  /** Buttons for the footer (complete, cancel, print). */
  actions?: ReactNode;
}

/** An order's lines and totals, as the cashier checks them before taking payment. */
export function OrderDetailDialog({ order, onClose, actions }: OrderDetailDialogProps) {
  return (
    <Dialog
      open={order !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {order ? (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <span className="font-mono">{order.number}</span>
              <Badge variant={ORDER_STATUS_BADGE[order.status]}>
                {ORDER_STATUS_LABELS[order.status]}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              {formatDateTime(order.created_at)}
              {order.placer ? ` · ${order.placer}` : null} · Bayar{" "}
              {PAYMENT_LABELS[order.payment_method]}
              {order.handler && order.handled_at
                ? ` · ${ORDER_STATUS_LABELS[order.status]} oleh ${order.handler}, ${formatDateTime(order.handled_at)}`
                : null}
            </DialogDescription>
          </DialogHeader>

          <ul className="flex max-h-[50dvh] flex-col divide-y overflow-y-auto">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-baseline justify-between gap-4 py-2">
                <div className="min-w-0">
                  <p className="font-medium">{item.name}</p>
                  <p className="numeric text-sm text-muted-foreground">
                    {formatNumber(item.quantity)} × {formatCurrency(item.price)}
                  </p>
                </div>
                <span className="numeric shrink-0">{formatCurrency(item.line_total)}</span>
              </li>
            ))}
          </ul>

          <Separator />
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
            {order.tax > 0 ? (
              <>
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="numeric text-right">{formatCurrency(order.subtotal)}</dd>
                <dt className="text-muted-foreground">Pajak ({formatTaxRate(order.tax_rate)})</dt>
                <dd className="numeric text-right">{formatCurrency(order.tax)}</dd>
              </>
            ) : null}
            <dt className="text-base font-semibold">Total</dt>
            <dd className="numeric text-right text-base font-semibold">
              {formatCurrency(order.total)}
            </dd>
            {order.payment_method === "tunai" && order.paid_amount !== null ? (
              <>
                <dt className="text-muted-foreground">Tunai</dt>
                <dd className="numeric text-right">{formatCurrency(order.paid_amount)}</dd>
                <dt className="text-muted-foreground">Kembalian</dt>
                <dd className="numeric text-right">{formatCurrency(order.change_amount ?? 0)}</dd>
              </>
            ) : null}
          </dl>

          {actions ? <DialogFooter className="gap-2">{actions}</DialogFooter> : null}
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
