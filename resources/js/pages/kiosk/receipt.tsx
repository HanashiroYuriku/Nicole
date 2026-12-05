import { Head, Link } from "@inertiajs/react";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";

import {
  printReceipt,
  ReceiptDivider,
  ReceiptRow,
  ThermalReceiptLayout,
  type ReceiptWidth,
} from "@/components/thermal-receipt-layout";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePersistedState } from "@/hooks/use-persisted-state";
import { formatTaxRate, ORDER_STATUS_LABELS, PAYMENT_LABELS } from "@/lib/orders";
import { formatDateTime, formatNumber } from "@/lib/utils";
import type { OrderRow, PageProps } from "@/types";

interface Store {
  name: string;
  address: string;
  phone: string;
}

type Props = PageProps<{ order: OrderRow; store: Store; backUrl: string }>;

const rupiah = (value: number) => formatNumber(value);

/**
 * An order's thermal receipt. Opened from the kiosk right after checkout (signed link) and
 * from the order list. The paper width is remembered per device.
 */
export default function Receipt({ order, store, backUrl }: Props) {
  const [width, setWidth] = usePersistedState<string>("receipt-width", "58mm");
  const paper: ReceiptWidth = width === "80mm" ? "80mm" : "58mm";

  return (
    <>
      <Head title={`Struk ${order.number}`} />
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 p-6">
        <div className="no-print flex w-full flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="lg" className="touch-target">
            <Link href={backUrl}>
              <ArrowLeftIcon aria-hidden />
              Kembali
            </Link>
          </Button>
          <ToggleGroup
            type="single"
            variant="outline"
            value={paper}
            onValueChange={(value) => {
              if (value) setWidth(value);
            }}
            aria-label="Lebar kertas"
          >
            <ToggleGroupItem value="58mm" className="touch-target px-4">
              58 mm
            </ToggleGroupItem>
            <ToggleGroupItem value="80mm" className="touch-target px-4">
              80 mm
            </ToggleGroupItem>
          </ToggleGroup>
          <Button size="lg" className="touch-target" onClick={printReceipt}>
            <PrinterIcon aria-hidden />
            Cetak
          </Button>
        </div>

        <ThermalReceiptLayout width={paper}>
          <div className="receipt-center">
            <p className="receipt-large">{store.name}</p>
            {store.address ? <p>{store.address}</p> : null}
            {store.phone ? <p>Telp. {store.phone}</p> : null}
          </div>
          <ReceiptDivider />
          <ReceiptRow label="No" value={order.number} />
          <ReceiptRow label="Waktu" value={formatDateTime(order.created_at)} />
          {order.handler ? <ReceiptRow label="Kasir" value={order.handler} /> : null}
          <ReceiptRow label="Status" value={ORDER_STATUS_LABELS[order.status]} />
          <ReceiptDivider />
          {order.items.map((item) => (
            <div key={item.id}>
              <p>{item.name}</p>
              <ReceiptRow
                label={`  ${item.quantity} x ${rupiah(item.price)}`}
                value={rupiah(item.line_total)}
              />
            </div>
          ))}
          <ReceiptDivider />
          {order.tax > 0 ? (
            <>
              <ReceiptRow label="Subtotal" value={rupiah(order.subtotal)} />
              <ReceiptRow label={`Pajak ${formatTaxRate(order.tax_rate)}`} value={rupiah(order.tax)} />
            </>
          ) : null}
          <ReceiptRow label="TOTAL" value={rupiah(order.total)} strong />
          {order.payment_method === "tunai" && order.paid_amount !== null ? (
            <>
              <ReceiptRow label="Tunai" value={rupiah(order.paid_amount)} />
              <ReceiptRow label="Kembali" value={rupiah(order.change_amount ?? 0)} />
            </>
          ) : (
            <ReceiptRow label="Bayar" value={PAYMENT_LABELS[order.payment_method]} />
          )}
          <ReceiptDivider />
          <p className="receipt-center">
            {order.status === "baru"
              ? "Tunjukkan struk ini ke kasir untuk membayar"
              : "Terima kasih atas kunjungan Anda"}
          </p>
        </ThermalReceiptLayout>

        <p className="no-print max-w-md text-center text-sm text-muted-foreground">
          Atur ukuran kertas di driver printer sesuai lebar roll, dan matikan opsi
          &ldquo;Header and footers&rdquo; di dialog cetak browser.
        </p>
      </div>
    </>
  );
}
