export type ThemePreference = "light" | "dark" | "system";

export interface SiteConfig {
  /** Fallback only: pages use the server's APP_NAME from the shared `app.name` prop. */
  name: string;
  /** BCP 47 locale for numbers and dates. */
  locale: string;
  /** ISO 4217 code used by formatCurrency(). */
  currency: string;
  /** Should match APP_TIMEZONE. */
  timeZone: string;
  defaultTheme: ThemePreference;
}

export const siteConfig: SiteConfig = {
  name: import.meta.env.VITE_APP_NAME ?? "Nicole",
  locale: "id-ID",
  currency: "IDR",
  timeZone: "Asia/Jakarta",
  defaultTheme: "system",
};
