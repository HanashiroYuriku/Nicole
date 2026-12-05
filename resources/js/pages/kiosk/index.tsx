import { useCallback, useEffect, useState } from "react";
import { Head, router } from "@inertiajs/react";
import { LayoutGridIcon } from "lucide-react";
import { toast } from "sonner";
import { route } from "ziggy-js";

import { CartPanel } from "@/components/kiosk/cart-panel";
import { cart, useCart } from "@/components/kiosk/cart-store";
import { OrderPlacedDialog } from "@/components/kiosk/order-placed-dialog";
import { ProductTile } from "@/components/kiosk/product-tile";
import { EmptyState } from "@/components/shared/empty-state";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useIdle } from "@/hooks/use-idle";
import { usePolling } from "@/hooks/use-polling";
import { CATEGORY_OPTIONS } from "@/lib/orders";
import type { KioskProduct, PageProps, PaymentMethod, PlacedOrder } from "@/types";

type Props = PageProps<{
  products: KioskProduct[];
  taxRate: number;
  lowStock: number;
  /** Unpaid orders are cancelled after this many minutes; 0 = never. */
  expireMinutes: number;
}>;

/** Prices and stock refresh this often while the screen is visible. */
const POLL_MS = 15_000;

/** A cart left untouched this long is emptied for the next customer. */
const IDLE_RESET_MS = 90_000;

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3";

/**
 * Self-order kiosk: customers pick products, choose how they will pay and send the order.
 * They pay at the cashier, who completes it on the Pesanan page. The server reprices the
 * order and checks stock at checkout; the cart only previews.
 */
export default function KioskIndex({ products, taxRate, lowStock, expireMinutes }: Props) {
  const lines = useCart();
  const [category, setCategory] = useState<string>("all");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tunai");
  const [processing, setProcessing] = useState(false);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  usePolling({ only: ["products"], intervalMs: POLL_MS, enabled: !processing });

  // Keep the cart's prices and limits in line with the latest catalog.
  useEffect(() => cart.sync(products), [products]);

  const shown = products.filter((product) => category === "all" || product.category === category);
  const categories = CATEGORY_OPTIONS.filter((option) =>
    products.some((product) => product.category === option.value),
  );

  function checkout() {
    router.post(
      route("kiosk.orders.store"),
      {
        lines: lines.map((line) => ({ product_id: line.productId, quantity: line.quantity })),
        payment_method: paymentMethod,
      },
      {
        preserveScroll: true,
        preserveState: true,
        onStart: () => setProcessing(true),
        onFinish: () => setProcessing(false),
        onFlash: (flash) => {
          if (flash.order) {
            cart.clear();
            setPlaced(flash.order);
          }
        },
        onError: (errors) => {
          // Sold out meanwhile, product hidden, ...: no field to show it on.
          toast.error(Object.values(errors)[0] ?? "Pesanan gagal dikirim.", { duration: 8000 });
        },
      },
    );
  }

  const closePlaced = useCallback(() => {
    setPlaced(null);
    setCategory("all");
  }, []);

  // A customer walked away mid-order: start fresh for the next one.
  const resetAbandoned = useCallback(() => {
    cart.clear();
    setCategory("all");
  }, []);
  useIdle({
    timeoutMs: IDLE_RESET_MS,
    onIdle: resetAbandoned,
    enabled: (lines.length > 0 || category !== "all") && !processing && placed === null,
  });

  return (
    <>
      <Head title="Kiosk" />
      <div className="grid h-full lg:grid-cols-[minmax(0,1fr)_26rem]">
        <section className="flex min-h-0 flex-col gap-4 overflow-y-auto p-4 lg:p-6" aria-label="Produk">
          <ToggleGroup
            type="single"
            variant="outline"
            value={category}
            onValueChange={(value) => {
              if (value) setCategory(value);
            }}
            aria-label="Kategori"
            className="scrollbar-none w-full shrink-0 justify-start overflow-x-auto"
          >
            <ToggleGroupItem value="all" className="touch-target px-4">
              Semua
            </ToggleGroupItem>
            {categories.map((option) => (
              <ToggleGroupItem key={option.value} value={option.value} className="touch-target px-4">
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          {shown.length === 0 ? (
            <EmptyState
              variant="bordered"
              icon={LayoutGridIcon}
              title="Belum ada produk"
              description="Produk aktif dari menu Produk tampil di sini."
            />
          ) : (
            <ul className={GRID} aria-label="Daftar produk">
              {shown.map((product) => (
                <li key={product.id} className="grid">
                  <ProductTile
                    product={product}
                    lowStock={lowStock}
                    inCart={lines.find((line) => line.productId === product.id)?.quantity ?? 0}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Below the products on narrow screens, a fixed column on wide ones. */}
        <aside
          className="flex max-h-[45dvh] min-h-0 flex-col border-t bg-muted/30 lg:max-h-none lg:border-t-0 lg:border-l"
          aria-label="Keranjang"
        >
          <CartPanel
            lines={lines}
            products={products}
            taxRate={taxRate}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
            processing={processing}
            onCheckout={checkout}
          />
        </aside>
      </div>

      <OrderPlacedDialog order={placed} expireMinutes={expireMinutes} onClose={closePlaced} />
    </>
  );
}
