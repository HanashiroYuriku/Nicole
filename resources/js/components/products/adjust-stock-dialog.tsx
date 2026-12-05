import { useEffect, type FormEvent } from "react";
import { useForm } from "@inertiajs/react";
import { route } from "ziggy-js";

import { FormField, FormInput } from "@/components/form/form-fields";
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
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatNumber } from "@/lib/utils";

type Direction = "in" | "out";

interface AdjustStockDialogProps {
  /** The product to adjust; null closes the dialog. Only products that track stock. */
  product: { id: number; name: string; stock: number | null } | null;
  onClose: () => void;
}

const NOTE_SUGGESTIONS: Record<Direction, string[]> = {
  in: ["Barang masuk", "Koreksi stok opname"],
  out: ["Rusak / kedaluwarsa", "Koreksi stok opname"],
};

/**
 * Goods received or a correction, as a difference (+/-) with a reason. The server applies
 * it to the current stock, so a sale made while this dialog is open is never overwritten.
 */
export function AdjustStockDialog({ product, onClose }: AdjustStockDialogProps) {
  const form = useForm({ direction: "in" as Direction, amount: "", note: "" });

  useEffect(() => {
    if (product) form.reset();
    // Reset only when another product is opened.
  }, [product?.id]);

  const amount = Number(form.data.amount || 0);
  const current = product?.stock ?? 0;
  const after = form.data.direction === "in" ? current + amount : current - amount;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!product) return;
    form.transform(({ direction, amount, note }) => ({
      quantity: direction === "in" ? Number(amount) : -Number(amount),
      note,
    }));
    form.post(route("products.stock", product.id), {
      preserveScroll: true,
      onSuccess: onClose,
    });
  }

  return (
    <Dialog
      open={product !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {product ? (
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Sesuaikan stok</DialogTitle>
              <DialogDescription>
                {product.name} · stok saat ini{" "}
                <span className="numeric font-medium text-foreground">{formatNumber(current)}</span>
              </DialogDescription>
            </DialogHeader>

            <ToggleGroup
              type="single"
              variant="outline"
              value={form.data.direction}
              onValueChange={(value) => {
                if (value) form.setData("direction", value as Direction);
              }}
              aria-label="Jenis penyesuaian"
              className="w-full"
            >
              <ToggleGroupItem value="in" className="flex-1">
                Tambah (+)
              </ToggleGroupItem>
              <ToggleGroupItem value="out" className="flex-1">
                Kurangi (−)
              </ToggleGroupItem>
            </ToggleGroup>

            <FormInput
              label="Jumlah"
              name="amount"
              value={form.data.amount}
              onChange={(value) => form.setData("amount", value.replace(/\D/g, ""))}
              error={(form.errors as Record<string, string | undefined>).quantity}
              description={
                amount > 0 ? (
                  <>
                    Stok menjadi <span className="numeric font-medium">{formatNumber(after)}</span>
                  </>
                ) : undefined
              }
              inputProps={{ inputMode: "numeric", autoComplete: "off", autoFocus: true }}
            />

            <FormField label="Keterangan" error={form.errors.note}>
              {({ id, controlProps }) => (
                <div className="flex flex-col gap-2">
                  <Input
                    {...controlProps}
                    id={id}
                    name="note"
                    maxLength={200}
                    value={form.data.note}
                    onChange={(event) => form.setData("note", event.target.value)}
                    placeholder="Mis. barang masuk dari pemasok"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {NOTE_SUGGESTIONS[form.data.direction].map((note) => (
                      <Button
                        key={note}
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => form.setData("note", note)}
                      >
                        {note}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </FormField>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <SubmitButton pending={form.processing} disabled={amount <= 0 || after < 0}>
                Simpan
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
