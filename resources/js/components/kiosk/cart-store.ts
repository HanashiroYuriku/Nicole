import { useSyncExternalStore } from "react";

import type { KioskProduct } from "@/types";

export interface CartLine {
  productId: number;
  name: string;
  /** Latest known price; the server reprices at checkout anyway. */
  price: number;
  quantity: number;
  /** null: no stock limit. */
  stock: number | null;
}

const STORAGE_KEY = "kiosk:cart";
export const MAX_QUANTITY = 999;

/**
 * The kiosk cart: a tiny module store, kept in sessionStorage so a reload (or a new
 * build forcing one) doesn't empty it, while closing the tab does.
 */
let lines: CartLine[] = load();
const listeners = new Set<() => void>();

function load(): CartLine[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    return [];
  }
}

function commit(next: CartLine[]) {
  lines = next;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: the cart still works for this page view.
  }
  for (const listener of listeners) listener();
}

function limit(line: Pick<CartLine, "stock">): number {
  return line.stock === null ? MAX_QUANTITY : Math.min(line.stock, MAX_QUANTITY);
}

export const cart = {
  add(product: KioskProduct) {
    const existing = lines.find((line) => line.productId === product.id);
    const quantity = (existing?.quantity ?? 0) + 1;
    if (quantity > limit(product)) return;
    commit(
      existing
        ? lines.map((line) => (line.productId === product.id ? { ...line, quantity } : line))
        : [
            ...lines,
            {
              productId: product.id,
              name: product.name,
              price: product.price,
              quantity: 1,
              stock: product.stock,
            },
          ],
    );
  },

  decrement(productId: number) {
    commit(
      lines
        .map((line) => (line.productId === productId ? { ...line, quantity: line.quantity - 1 } : line))
        .filter((line) => line.quantity > 0),
    );
  },

  clear() {
    commit([]);
  },

  /**
   * Brings the cart in line with a fresh catalog (polling): current names, prices and
   * stock, products no longer sold removed, quantities capped at what is left.
   */
  sync(products: readonly KioskProduct[]) {
    if (lines.length === 0) return;
    const byId = new Map(products.map((product) => [product.id, product]));
    const next = lines.flatMap((line) => {
      const product = byId.get(line.productId);
      if (!product) return [];
      const updated = { ...line, name: product.name, price: product.price, stock: product.stock };
      const quantity = Math.min(line.quantity, limit(updated));
      return quantity > 0 ? [{ ...updated, quantity }] : [];
    });
    if (JSON.stringify(next) !== JSON.stringify(lines)) commit(next);
  },
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, () => lines);
}

export function canAddMore(line: CartLine): boolean {
  return line.quantity < limit(line);
}
