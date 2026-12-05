import { useEffect, type FormEvent } from "react";
import { useForm } from "@inertiajs/react";
import { CheckIcon } from "lucide-react";
import { toast } from "sonner";
import { route } from "ziggy-js";

import { FormInput } from "@/components/form/form-fields";
import { SubmitButton } from "@/components/form/submit-button";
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
import type { OrderRow } from "@/types";

/** Common notes, for one-tap amounts. */
const NOTES = [5_000, 10_000, 20_000, 50_000, 100_000];

/** Quick amounts at or above the total: exact change, then the next bills. */
function quickAmounts(total: number): number[] {
  const rounded = NOTES.map((note) => Math.ceil(total / note) * note);
  return [...new Set([total, ...rounded])].sort((a, b) => a - b).slice(0, 4);
}

/**
 * Completing an order. For cash the cashier enters what the customer handed over and sees
 * the change; QRIS and card are taken as paid exactly.
 */
export function CompleteOrderDialog({
  order,
  onClose,
  onCompleted,
}: {
  order: OrderRow | null;
  onClose: () => void;
  onCompleted?: () => void;
}) {
  const form = useForm({ paid_amount: "" });
  const cash = order?.payment_method === "tunai";

  useEffect(() => {
    // Fresh form per order (keyed on the id, not the polled object).
    if (order) form.reset();
  }, [order?.id]);

  const paid = Number(form.data.paid_amount || 0);
  const change = order ? paid - order.total : 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!order) return;
    form.transform((data) => (cash ? data : {}));
    form.patch(route("orders.complete", order.id), {
      preserveScroll: true,
      onSuccess: () => {
        onClose();
        onCompleted?.();
      },
      onError: (errors) => {
        // "Already completed by another cashier" has no field here.
        if (errors.status) toast.error(errors.status);
      },
    });
  }

  return (
    <Dialog
      open={order !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {order ? (
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Selesaikan pesanan {order.number}</DialogTitle>
              <DialogDescription>
                Total <span className="numeric font-medium text-foreground">{formatCurrency(order.total)}</span>{" "}
                · bayar {PAYMENT_LABELS[order.payment_method]}
              </DialogDescription>
            </DialogHeader>

            {cash ? (
              <>
                <FormInput
                  label="Uang diterima (Rp)"
                  name="paid_amount"
                  value={form.data.paid_amount}
                  onChange={(value) => form.setData("paid_amount", value.replace(/\D/g, ""))}
                  error={form.errors.paid_amount}
                  inputProps={{ inputMode: "numeric", autoComplete: "off", autoFocus: true }}
                />
                <div className="flex flex-wrap gap-2">
                  {quickAmounts(order.total).map((amount) => (
                    <Button
                      key={amount}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => form.setData("paid_amount", String(amount))}
                    >
                      {amount === order.total ? "Uang pas" : formatCurrency(amount)}
                    </Button>
                  ))}
                </div>
                <div className="flex items-baseline justify-between rounded-lg border bg-muted/40 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Kembalian</span>
                  <span className="numeric text-2xl font-semibold">
                    {paid >= order.total ? formatCurrency(change) : "—"}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Pastikan pembayaran {PAYMENT_LABELS[order.payment_method]} sebesar{" "}
                {formatCurrency(order.total)} sudah diterima.
              </p>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <SubmitButton pending={form.processing} disabled={cash && paid < order.total}>
                <CheckIcon aria-hidden />
                Selesai
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
