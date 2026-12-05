import { useCallback, useSyncExternalStore } from "react";

import { siteConfig, type ThemePreference } from "@/config/site";

/** Same key as the inline script in resources/views/app.blade.php. */
const STORAGE_KEY = "app-theme";
const CHANGE_EVENT = "app:theme-change";
const DARK_QUERY = "(prefers-color-scheme: dark)";

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // Storage blocked: fall through to the default.
  }
  return siteConfig.defaultTheme;
}

function resolve(theme: ThemePreference): "light" | "dark" {
  if (theme !== "system") return theme;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function apply(theme: ThemePreference): void {
  // Switch without every element animating its colors.
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(style);
  document.documentElement.classList.toggle("dark", resolve(theme) === "dark");
  // Force a style recalculation before transitions come back.
  void window.getComputedStyle(document.body).opacity;
  window.setTimeout(() => style.remove(), 1);
}

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY);
  const onSystemChange = () => {
    if (readPreference() === "system") apply("system");
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  media.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
    media.removeEventListener("change", onSystemChange);
  };
}

/**
 * Light / dark / system theme, remembered per browser. The class on <html> is set before
 * the first paint by the inline script in app.blade.php; this hook keeps it in sync.
 */
export function useTheme(): {
  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemePreference) => void;
} {
  const theme = useSyncExternalStore(subscribe, readPreference, () => siteConfig.defaultTheme);
  const resolvedTheme = useSyncExternalStore(
    subscribe,
    () => resolve(readPreference()),
    () => "light" as const,
  );

  const setTheme = useCallback((next: ThemePreference) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not persisted, still applied for this page.
    }
    apply(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { theme, resolvedTheme, setTheme };
}

export function isThemePreference(value: string): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}
