import type { OrderStatus, PaymentMethod, ProductCategory, StockMovementType } from "@/types";

/**
 * Display names of the product and order enums (App\Enums\ProductCategory, OrderStatus,
 * PaymentMethod). Add a case here and in the enum together.
 */
export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  makanan: "Makanan",
  minuman: "Minuman",
  merchandise: "Merchandise",
  jasa: "Jasa",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  baru: "Baru",
  selesai: "Selesai",
  batal: "Batal",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  tunai: "Tunai",
  qris: "QRIS",
  kartu: "Kartu",
};

export const STOCK_MOVEMENT_LABELS: Record<StockMovementType, string> = {
  awal: "Stok awal",
  penjualan: "Penjualan",
  batal: "Pesanan batal",
  penyesuaian: "Penyesuaian",
};

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

export const CATEGORY_OPTIONS = options(CATEGORY_LABELS);
export const ORDER_STATUS_OPTIONS = options(ORDER_STATUS_LABELS);
export const PAYMENT_OPTIONS = options(PAYMENT_LABELS);

/** Badge look per order status. */
export const ORDER_STATUS_BADGE: Record<OrderStatus, "default" | "secondary" | "destructive"> = {
  baru: "default",
  selesai: "secondary",
  batal: "destructive",
};

/**
 * Same rounding as PlaceOrder (`round(subtotal * rate)`), for the kiosk's cart preview.
 * The server recomputes everything at checkout; this is only what the customer sees first.
 */
export function computeTotals(subtotal: number, taxRate: number) {
  const tax = Math.round(subtotal * taxRate);
  return { subtotal, tax, total: subtotal + tax };
}

/** 0.11 → "11%". */
export function formatTaxRate(rate: number): string {
  return `${Math.round(rate * 10000) / 100}%`;
}
