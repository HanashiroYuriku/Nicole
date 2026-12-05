import { PlusIcon } from "lucide-react";

import { cart } from "@/components/kiosk/cart-store";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS } from "@/lib/orders";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import type { KioskProduct } from "@/types";

interface ProductTileProps {
  product: KioskProduct;
  /** How many are already in the cart. */
  inCart: number;
  lowStock: number;
}

/** One product as a large touch button. Tapping adds one to the cart. */
export function ProductTile({ product, inCart, lowStock }: ProductTileProps) {
  const available = product.stock === null ? null : product.stock - inCart;
  const soldOut = available !== null && available <= 0;

  const stockLabel =
    product.stock === 0
      ? "Habis"
      : soldOut
        ? "Semua sudah di keranjang"
        : available !== null && available <= lowStock
          ? `Sisa ${formatNumber(available)}`
          : null;

  return (
    <button
      type="button"
      onClick={() => cart.add(product)}
      disabled={soldOut}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-card text-left shadow-xs transition-[transform,background-color,border-color] outline-none select-none",
        "hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        inCart > 0 && "border-primary/40 bg-primary/5",
      )}
    >
      {product.image_url ? (
        <img
          src={product.image_url}
          alt=""
          loading="lazy"
          className="aspect-[4/3] w-full border-b object-cover"
        />
      ) : null}
      <div className="flex min-h-32 flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-1">
          {/* The accessible name is the visible text, prefixed with the action. */}
          <span className="sr-only">Tambah </span>
          <p className="text-xs text-muted-foreground">{CATEGORY_LABELS[product.category]}</p>
          <p className="leading-snug font-medium text-balance">{product.name}</p>
        </div>
        <div className="flex items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="numeric text-base font-semibold">{formatCurrency(product.price)}</p>
            {stockLabel ? (
              <p className={cn("text-xs", soldOut ? "text-muted-foreground" : "font-medium text-destructive")}>
                {stockLabel}
              </p>
            ) : null}
          </div>
          {inCart > 0 ? (
            <Badge className="numeric h-7 min-w-7 rounded-full px-2 text-sm" aria-hidden>
              {inCart}
            </Badge>
          ) : (
            <span
              aria-hidden
              className="flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground group-disabled:bg-muted group-disabled:text-muted-foreground"
            >
              <PlusIcon className="size-4" />
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
