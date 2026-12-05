import { siteConfig } from "@/config/site";

/**
 * Class merging (clsx-style conditionals + Tailwind conflict resolution).
 * Re-exported so app code has one import to swap if the engine ever changes.
 */
export { cn } from "cn";

type DateInput = Date | string | number;

function toDate(value: DateInput): Date | undefined {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function formatCurrency(
  amount: number,
  options: Intl.NumberFormatOptions & { currency?: string } = {},
): string {
  const { currency = siteConfig.currency, ...rest } = options;
  return new Intl.NumberFormat(siteConfig.locale, {
    style: "currency",
    currency,
    // IDR reads cleaner without ",00".
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
    ...rest,
  }).format(amount);
}

export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat(siteConfig.locale, options).format(value);
}

/** Compact form for KPI tiles: 1.250.000 → "1,3 jt". */
export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat(siteConfig.locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatDate(
  value: DateInput | null | undefined,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  const date = value === null || value === undefined ? undefined : toDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat(siteConfig.locale, {
    timeZone: siteConfig.timeZone,
    ...options,
  }).format(date);
}

export function formatDateTime(value: DateInput | null | undefined): string {
  return formatDate(value, { dateStyle: "medium", timeStyle: "short" });
}

/** `YYYY-MM-DD` in the app's time zone, the format date inputs and the backend use. */
export function toIsoDate(value: DateInput = new Date()): string {
  const date = toDate(value) ?? new Date();
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: siteConfig.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** "Hanashiro Yuriku" → "HY", for avatar fallbacks. */
export function getInitials(name: string, max = 2): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, max)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
