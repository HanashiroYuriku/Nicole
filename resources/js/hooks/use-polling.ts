import { useCallback, useEffect, useRef } from "react";
import { router } from "@inertiajs/react";

export interface UsePollingOptions {
  /** Props to refresh, e.g. `["orders", "stats"]`. Only these are sent by the server. */
  only: string[];
  /** Time between the end of one reload and the start of the next. Default 15 s. */
  intervalMs?: number;
  /** Turn polling off without unmounting (e.g. while a dialog is open). */
  enabled?: boolean;
}

/**
 * Short polling: the shared-hosting stand-in for WebSockets. Reloads the given props with a
 * partial Inertia reload (`router.reload({ only })`, which always preserves scroll and
 * component state and runs as an async visit, so it never cancels a form the user is
 * submitting).
 *
 * To keep the load on the host small it
 *  - pauses while the tab is hidden and reloads right away when it becomes visible again,
 *  - skips ticks while offline,
 *  - waits for one reload to finish before scheduling the next (no pile-up on a slow host).
 *
 *   usePolling({ only: ["queue"], intervalMs: 10_000 });
 *
 * The controller should pass polled props as closures (`'queue' => fn () => ...`) so a
 * partial reload evaluates only those.
 */
export function usePolling({
  only,
  intervalMs = 15_000,
  enabled = true,
}: UsePollingOptions): { refresh: () => void } {
  // Callers usually pass an array literal; key the effect on its contents.
  const onlyKey = only.join(",");
  const inFlight = useRef(false);

  const refresh = useCallback(() => {
    if (inFlight.current) return;
    inFlight.current = true;
    router.reload({
      only: onlyKey.split(",").filter(Boolean),
      showProgress: false,
      preserveErrors: true,
      onFinish: () => {
        inFlight.current = false;
      },
    });
  }, [onlyKey]);

  useEffect(() => {
    if (!enabled || onlyKey === "") return;

    let timer: number | undefined;

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(tick, intervalMs);
    };

    function tick() {
      if (document.hidden) return; // resumed by visibilitychange
      if (navigator.onLine) refresh();
      schedule();
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        window.clearTimeout(timer);
      } else {
        // Coming back to the tab: the data may be old, refresh now.
        tick();
      }
    };

    schedule();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled, intervalMs, onlyKey, refresh]);

  return { refresh };
}
