import { route } from "ziggy-js";

/**
 * CSRF helpers for code that talks to Laravel outside Inertia. Inertia's own requests need
 * none of this: they send the XSRF-TOKEN cookie, which every web response refreshes.
 */

export function getCsrfToken(): string | null {
  return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? null;
}

export function setCsrfToken(token: string): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
  if (meta) meta.content = token;
}

export interface KeepAliveResponse {
  csrf_token: string;
  authenticated: boolean;
  lifetime_minutes: number;
}

/**
 * Calls GET /keep-alive: resets the session's idle timer, refreshes the XSRF-TOKEN cookie
 * and the `<meta name="csrf-token">`. Resolves to null when the server can't be reached.
 */
export async function pingKeepAlive(): Promise<KeepAliveResponse | null> {
  try {
    const response = await fetch(route("keep-alive"), {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as KeepAliveResponse;
    setCsrfToken(body.csrf_token);
    return body;
  } catch {
    return null;
  }
}
