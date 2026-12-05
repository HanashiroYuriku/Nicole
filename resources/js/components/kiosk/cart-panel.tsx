import { LoaderCircleIcon, MinusIcon, PlusIcon, ShoppingCartIcon, Trash2Icon, XIcon } from "lucide-react";

import { canAddMore, cart, type CartLine } from "@/components/kiosk/cart-store";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { computeTotals, formatTaxRate, PAYMENT_OPTIONS } from "@/lib/orders";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { KioskProduct, PaymentMethod } from "@/types";

interface CartPanelProps {
  lines: CartLine[];
  products: readonly KioskProduct[];
  taxRate: number;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  processing: boolean;
  onCheckout: () => void;
}

/** The order being built: lines with quantity controls, totals, payment method, checkout. */
export function CartPanel({
  lines,
  products,
  taxRate,
  paymentMethod,
  onPaymentMethodChange,
  processing,
  onCheckout,
}: CartPanelProps) {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const totals = computeTotals(
    lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
    taxRate,
  );

  return (
    <>
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
        <h2 className="text-base font-semibold">
          Pesanan
          {itemCount > 0 ? (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {formatNumber(itemCount)} item
            </span>
          ) : null}
        </h2>
        {lines.length > 0 ? (
          <ConfirmDialog
            title="Kosongkan pesanan?"
            description="Semua item di keranjang akan dihapus."
            confirmLabel="Kosongkan"
            destructive
            onConfirm={cart.clear}
          >
            <Button variant="ghost" size="sm">
              <XIcon aria-hidden />
              Kosongkan
            </Button>
          </ConfirmDialog>
        ) : null}
      </div>

      {lines.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={ShoppingCartIcon}
          title="Keranjang kosong"
          description="Sentuh produk untuk menambahkannya."
        />
      ) : (
        <ul className="min-h-0 flex-1 divide-y overflow-y-auto px-4" aria-label="Isi pesanan">
          {lines.map((line) => (
            <CartLineRow
              key={line.productId}
              line={line}
              product={products.find((product) => product.id === line.productId)}
            />
          ))}
        </ul>
      )}

      <div className="space-y-4 border-t bg-background/60 p-4">
        <dl className="space-y-1.5 text-sm">
          {totals.tax > 0 ? (
            <>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="numeric">{formatCurrency(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Pajak ({formatTaxRate(taxRate)})</dt>
                <dd className="numeric">{formatCurrency(totals.tax)}</dd>
              </div>
            </>
          ) : null}
          <div className="flex justify-between text-base font-semibold">
            <dt>Total</dt>
            <dd className="numeric">{formatCurrency(totals.total)}</dd>
          </div>
        </dl>

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground" id="payment-method-label">
            Bayar di kasir dengan
          </p>
          <ToggleGroup
            type="single"
            variant="outline"
            value={paymentMethod}
            onValueChange={(value) => {
              // Ignore the "deselect" a second tap on the active option would cause.
              if (value) onPaymentMethodChange(value as PaymentMethod);
            }}
            aria-labelledby="payment-method-label"
            className="w-full"
          >
            {PAYMENT_OPTIONS.map((option) => (
              <ToggleGroupItem key={option.value} value={option.value} className="touch-target flex-1">
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <Button
          size="lg"
          className="touch-target w-full text-base"
          disabled={lines.length === 0 || processing}
          onClick={onCheckout}
        >
          {processing ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : null}
          {processing ? "Memproses…" : `Pesan · ${formatCurrency(totals.total)}`}
        </Button>
      </div>
    </>
  );
}

function CartLineRow({ line, product }: { line: CartLine; product: KioskProduct | undefined }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{line.name}</p>
        <p className="numeric text-sm text-muted-foreground">
          {formatCurrency(line.price)} × {formatNumber(line.quantity)}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          className="touch-target"
          onClick={() => cart.decrement(line.productId)}
          aria-label={line.quantity === 1 ? `Hapus ${line.name}` : `Kurangi ${line.name}`}
        >
          {line.quantity === 1 ? <Trash2Icon aria-hidden /> : <MinusIcon aria-hidden />}
        </Button>
        <span className="numeric w-8 text-center font-medium" aria-live="polite">
          {line.quantity}
        </span>
        <Button
          variant="outline"
          size="icon"
          className="touch-target"
          disabled={!product || !canAddMore(line)}
          onClick={() => product && cart.add(product)}
          aria-label={`Tambah ${line.name}`}
        >
          <PlusIcon aria-hidden />
        </Button>
      </div>
      <p className="numeric w-24 text-right font-medium">
        {formatCurrency(line.price * line.quantity)}
      </p>
    </li>
  );
}
