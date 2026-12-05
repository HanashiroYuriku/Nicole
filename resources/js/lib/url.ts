export type QueryValue = string | number | boolean | null | undefined | readonly (string | number)[];

/**
 * Adds query params to a URL. Empty values (undefined, null, "", []) are skipped, arrays
 * become `key[]=a&key[]=b`.
 *
 *   withQuery(route("users.export", { format: "xlsx" }), state.query)
 */
export function withQuery(url: string, params: Record<string, QueryValue> = {}): string {
  const target = new URL(url, window.location.origin);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      target.searchParams.delete(`${key}[]`);
      for (const item of value) target.searchParams.append(`${key}[]`, String(item));
    } else {
      target.searchParams.set(key, String(value));
    }
  }
  return target.origin === window.location.origin
    ? `${target.pathname}${target.search}${target.hash}`
    : target.toString();
}

/**
 * Starts a file download (Excel, PDF) with a plain browser navigation. Never use Inertia's
 * router for a file: it expects a page response and shows the bytes as an error dialog.
 */
export function downloadFile(url: string, params?: Record<string, QueryValue>): void {
  window.location.href = withQuery(url, params);
}
