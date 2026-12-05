import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type ReceiptWidth = "58mm" | "80mm";

interface ThermalReceiptLayoutProps {
  /** Paper roll width. The printable area is about 48 mm (58) or 72 mm (80). */
  width?: ReceiptWidth;
  children: ReactNode;
  /** Open the print dialog once the receipt (and its fonts) are ready. */
  autoPrint?: boolean;
  className?: string;
}

/**
 * The printable receipt. While printing, only this element is kept (resources/css/print.css):
 * the dashboard, dialogs around it and buttons are removed, the page margin is 0 and the
 * text is black monospace, which thermal printers render crisply. On screen it shows as a
 * paper slip, so it can sit in a dialog or on its own page:
 *
 *   <ThermalReceiptLayout width="58mm">
 *     <p className="receipt-center receipt-strong">TOKO</p>
 *     <ReceiptDivider />
 *     <ReceiptRow label="Kopi x2" value="36.000" />
 *   </ThermalReceiptLayout>
 *   <Button className="no-print" onClick={printReceipt}>Cetak</Button>
 *
 * Use the utilities in print.css (receipt-row, receipt-divider, receipt-center,
 * receipt-strong, receipt-large) or the helpers below. Elements with `no-print` never print.
 */
export function ThermalReceiptLayout({
  width = "80mm",
  children,
  autoPrint = false,
  className,
}: ThermalReceiptLayoutProps) {
  const printed = useRef(false);

  useEffect(() => {
    if (!autoPrint || printed.current) return;
    printed.current = true;
    let cancelled = false;
    // Wait for web fonts, or the first print may use a fallback font with other widths.
    void document.fonts.ready.then(() => {
      if (!cancelled) printReceipt();
    });
    return () => {
      cancelled = true;
    };
  }, [autoPrint]);

  return (
    // The paper look is on-screen only: print.css strips this wrapper's box when printing,
    // so the printable width stays exactly the roll's print area.
    <div className={cn("mx-auto w-fit rounded-sm bg-white px-[3mm] shadow-md ring-1 ring-black/10", className)}>
      <div data-print-root data-receipt-width={width}>
        {children}
      </div>
    </div>
  );
}

/** One line: label on the left, value right-aligned (prices, totals). */
export function ReceiptRow({
  label,
  value,
  strong = false,
}: {
  label: ReactNode;
  value: ReactNode;
  strong?: boolean;
}) {
  return (
    <div className={cn("receipt-row", strong && "receipt-strong")}>
      <span className="min-w-0 wrap-break-word">{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** Dashed separator line. */
export function ReceiptDivider() {
  return <hr className="receipt-divider" />;
}

/** Opens the browser's print dialog (USB/Bluetooth thermal printer set as the printer). */
export function printReceipt(): void {
  window.print();
}
