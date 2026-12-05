import { useSyncExternalStore } from "react";

/**
 * Open state of the command palette, so any component (e.g. the topbar search button) can
 * open it. A tiny external store instead of a state library.
 */
let open = false;
const listeners = new Set<() => void>();

function setOpen(next: boolean): void {
  if (open === next) return;
  open = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCommandPalette(): {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
} {
  const value = useSyncExternalStore(
    subscribe,
    () => open,
    () => false,
  );
  return { open: value, setOpen, toggle: () => setOpen(!open) };
}
