import { useState } from "react";
import { Head } from "@inertiajs/react";
import { HistoryIcon, PackagePlusIcon } from "lucide-react";

import { AdjustStockDialog } from "@/components/products/adjust-stock-dialog";
import { ProductForm } from "@/components/products/product-form";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { STOCK_MOVEMENT_LABELS } from "@/lib/orders";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import type { PageProps, ProductRow, StockMovementRow } from "@/types";

type Props = PageProps<{ product: ProductRow; movements: StockMovementRow[]; maxImageKb: number }>;

export default function ProductEdit({ product, movements, maxImageKb }: Props) {
  const [adjusting, setAdjusting] = useState(false);

  return (
    <>
      <Head title={`Ubah ${product.name}`} />
      <PageHeader
        title="Ubah produk"
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={product.is_active ? "secondary" : "destructive"}>
              {product.is_active ? "Tampil di kiosk" : "Disembunyikan"}
            </Badge>
            Diubah {formatDateTime(product.updated_at)}. Pesanan lama tetap memakai nama dan
            harga saat dipesan.
          </span>
        }
      />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,42rem)_minmax(0,1fr)]">
        <ProductForm product={product} maxImageKb={maxImageKb} />

        {product.stock !== null ? (
          <Card>
            <CardHeader>
              <CardTitle>Riwayat stok</CardTitle>
              <CardDescription>
                Stok saat ini{" "}
                <span className="numeric font-medium text-foreground">{formatNumber(product.stock)}</span>
                . Menampilkan {movements.length} perubahan terakhir.
              </CardDescription>
              <CardAction>
                <Button size="sm" variant="outline" onClick={() => setAdjusting(true)}>
                  <PackagePlusIcon aria-hidden />
                  Sesuaikan stok
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {movements.length === 0 ? (
                <EmptyState icon={HistoryIcon} title="Belum ada perubahan stok" />
              ) : (
                <ul className="divide-y">
                  {movements.map((movement) => (
                    <li key={movement.id} className="flex items-start justify-between gap-4 py-2.5 first:pt-0">
                      <div className="min-w-0 text-sm">
                        <p className="font-medium">
                          {STOCK_MOVEMENT_LABELS[movement.type]}
                          {movement.order_number ? (
                            <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                              {movement.order_number}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(movement.created_at)}
                          {movement.user ? ` · ${movement.user}` : null}
                          {movement.note ? ` · ${movement.note}` : null}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p
                          className={cn(
                            "numeric font-medium",
                            movement.quantity > 0 ? "text-success" : "text-destructive",
                          )}
                        >
                          {movement.quantity > 0 ? "+" : "−"}
                          {formatNumber(Math.abs(movement.quantity))}
                        </p>
                        <p className="numeric text-xs text-muted-foreground">
                          sisa {formatNumber(movement.stock_after)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>

      <AdjustStockDialog product={adjusting ? product : null} onClose={() => setAdjusting(false)} />
    </>
  );
}
