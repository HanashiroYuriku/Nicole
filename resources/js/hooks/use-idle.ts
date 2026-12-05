import { useEffect, useRef } from "react";

const EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

/**
 * Calls `onIdle` once after `timeoutMs` without any touch, click, key or scroll. The timer
 * restarts on every interaction and whenever `enabled` turns on. For public screens that
 * should reset themselves, e.g. a kiosk cart left behind by a customer:
 *
 *   useIdle({ timeoutMs: 90_000, enabled: lines.length > 0, onIdle: cart.clear });
 */
export function useIdle({
  timeoutMs,
  onIdle,
  enabled = true,
}: {
  timeoutMs: number;
  onIdle: () => void;
  enabled?: boolean;
}): void {
  const callback = useRef(onIdle);
  useEffect(() => {
    callback.current = onIdle;
  }, [onIdle]);

  useEffect(() => {
    if (!enabled) return;

    let timer = window.setTimeout(() => callback.current(), timeoutMs);
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => callback.current(), timeoutMs);
    };

    for (const event of EVENTS) window.addEventListener(event, restart, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const event of EVENTS) window.removeEventListener(event, restart);
    };
  }, [enabled, timeoutMs]);
}
