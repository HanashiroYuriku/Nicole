import { router } from "@inertiajs/react";
import { toast } from "sonner";

import type { FlashMessage } from "@/types";

const RELOAD_GUARD_KEY = "app:419-reload-at";

/**
 * Global Inertia listeners, installed once in app.tsx before the app mounts.
 *
 * 1. Flash toasts. `page.flash` arrives once per server flash and is never stored in
 *    history, so a toast is not repeated on back/forward or by a polling reload.
 * 2. 419 Page Expired. The server already answers expired Inertia requests with a redirect
 *    back and a warning (bootstrap/app.php); this is the fallback for any 419 that still
 *    reaches the client: show a notice and reload the page for a fresh session and token,
 *    instead of Inertia's dialog with Laravel's raw error page.
 * 3. Network errors get a toast instead of a silent failure.
 */
export function installSessionGuard(): void {
  router.on("flash", (event) => showFlash(event.detail.flash));

  router.on("httpException", (event) => {
    if (event.detail.response.status !== 419) return;
    reloadAfterExpiredSession();
    return false; // handled: no error dialog
  });

  router.on("networkError", () => {
    toast.error("Tidak dapat menghubungi server. Periksa koneksi Anda.", {
      id: "network-error",
    });
  });
}

export function showFlash(flash: FlashMessage): void {
  if (flash.success) toast.success(flash.success);
  if (flash.error) toast.error(flash.error);
  if (flash.warning) toast.warning(flash.warning);
  if (flash.info) toast.info(flash.info);
}

/** Reloads once; a second 419 within a minute (reload loop) only shows the notice. */
export function reloadAfterExpiredSession(): void {
  const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? 0);
  const looping = Date.now() - last < 60_000;

  toast.warning(
    looping
      ? "Sesi tidak dapat diperbarui. Muat ulang halaman secara manual."
      : "Sesi Anda telah berakhir. Memuat ulang halaman…",
    { id: "session-expired" },
  );
  if (looping) return;

  sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
  window.setTimeout(() => window.location.reload(), 1500);
}
