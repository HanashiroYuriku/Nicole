import { useEffect, useRef } from "react";

import { pingKeepAlive, type KeepAliveResponse } from "@/lib/csrf";

export interface UseKeepAliveOptions {
  /** Default 30 minutes. Keep it well under SESSION_LIFETIME (120 by default). */
  intervalMs?: number;
  enabled?: boolean;
  /** Called after every successful ping, e.g. to notice that the user was signed out. */
  onPing?: (response: KeepAliveResponse) => void;
}

/**
 * Keeps the session (and its CSRF token) alive on screens that sit idle for hours, such as
 * a kiosk, a queue board or a cashier between customers, so the next submit doesn't fail
 * with 419. Also pings when the tab becomes visible again or the network comes back, if the
 * last ping is older than half the interval (a sleeping device skips timers).
 */
export function useKeepAlive({
  intervalMs = 30 * 60 * 1000,
  enabled = true,
  onPing,
}: UseKeepAliveOptions = {}): void {
  const onPingRef = useRef(onPing);
  useEffect(() => {
    onPingRef.current = onPing;
  }, [onPing]);

  useEffect(() => {
    if (!enabled) return;

    let lastPing = Date.now();

    const ping = async () => {
      lastPing = Date.now();
      const response = await pingKeepAlive();
      if (response) onPingRef.current?.(response);
    };

    const pingIfStale = () => {
      if (!document.hidden && Date.now() - lastPing > intervalMs / 2) void ping();
    };

    const timer = window.setInterval(() => void ping(), intervalMs);
    document.addEventListener("visibilitychange", pingIfStale);
    window.addEventListener("online", pingIfStale);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", pingIfStale);
      window.removeEventListener("online", pingIfStale);
    };
  }, [enabled, intervalMs]);
}
