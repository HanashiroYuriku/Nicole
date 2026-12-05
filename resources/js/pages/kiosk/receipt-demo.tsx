import { useState } from "react";
import { Head, Link } from "@inertiajs/react";
import { ArrowLeftIcon, PrinterIcon } from "lucide-react";
import { route } from "ziggy-js";

import {
  printReceipt,
  ReceiptDivider,
  ReceiptRow,
  ThermalReceiptLayout,
  type ReceiptWidth,
} from "@/components/thermal-receipt-layout";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatDateTime, formatNumber } from "@/lib/utils";
import type { PageProps } from "@/types";

interface ReceiptLine {
  name: string;
  qty: number;
  price: number;
}

interface Receipt {
  store: { name: string; address: string; phone: string };
  number: string;
  cashier: string;
  issued_at: string;
  lines: ReceiptLine[];
  paid: number;
  payment_method: string;
}

const rupiah = (value: number) => formatNumber(value);

export default function ReceiptDemo({ receipt }: PageProps<{ receipt: Receipt }>) {
  const [width, setWidth] = useState<ReceiptWidth>("58mm");
  const total = receipt.lines.reduce((sum, line) => sum + line.qty * line.price, 0);

  return (
    <>
      <Head title="Contoh struk" />
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 p-6">
        <div className="no-print flex w-full flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="lg" className="touch-target">
            <Link href={route("kiosk.index")}>
              <ArrowLeftIcon aria-hidden />
              Kembali
            </Link>
          </Button>
          <ToggleGroup
            type="single"
            variant="outline"
            value={width}
            onValueChange={(value) => {
              if (value === "58mm" || value === "80mm") setWidth(value);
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

        <ThermalReceiptLayout width={width}>
          <div className="receipt-center">
            <p className="receipt-large">{receipt.store.name}</p>
            <p>{receipt.store.address}</p>
            <p>Telp. {receipt.store.phone}</p>
          </div>
          <ReceiptDivider />
          <ReceiptRow label="No" value={receipt.number} />
          <ReceiptRow label="Kasir" value={receipt.cashier} />
          <ReceiptRow label="Waktu" value={formatDateTime(receipt.issued_at)} />
          <ReceiptDivider />
          {receipt.lines.map((line) => (
            <div key={line.name}>
              <p>{line.name}</p>
              <ReceiptRow
                label={`  ${line.qty} x ${rupiah(line.price)}`}
                value={rupiah(line.qty * line.price)}
              />
            </div>
          ))}
          <ReceiptDivider />
          <ReceiptRow label="TOTAL" value={rupiah(total)} strong />
          <ReceiptRow label={receipt.payment_method} value={rupiah(receipt.paid)} />
          <ReceiptRow label="Kembali" value={rupiah(receipt.paid - total)} />
          <ReceiptDivider />
          <p className="receipt-center">Terima kasih atas kunjungan Anda</p>
        </ThermalReceiptLayout>

        <p className="no-print max-w-md text-center text-sm text-muted-foreground">
          Atur ukuran kertas di driver printer sesuai lebar roll, dan matikan opsi
          &ldquo;Header and footers&rdquo; di dialog cetak browser.
        </p>
      </div>
    </>
  );
}
