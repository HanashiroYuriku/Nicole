import "../css/app.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";

import { createInertiaApp, type ResolvedComponent } from "@inertiajs/react";
import { createRoot } from "react-dom/client";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { siteConfig } from "@/config/site";
import { AppLayout } from "@/layouts/app-layout";
import { AuthLayout } from "@/layouts/auth-layout";
import { KioskLayout } from "@/layouts/kiosk-layout";
import { installSessionGuard } from "@/lib/session-guard";

// Flash toasts, 419 recovery and network errors (before the first page renders, so a
// flash on the initial page load is shown too).
installSessionGuard();

const pages = import.meta.glob<{ default: ResolvedComponent }>("./pages/**/*.tsx");

/**
 * Default layout by page folder. A page can override it with its own `layout`:
 *
 *   Page.layout = (page: ReactNode) => <KioskLayout header={false}>{page}</KioskLayout>;
 *
 * Layouts are persistent: they stay mounted between visits to pages that share them.
 */
function defaultLayout(name: string) {
  if (name.startsWith("auth/")) return AuthLayout;
  if (name.startsWith("kiosk/")) return KioskLayout;
  if (name === "error") return null;
  return AppLayout;
}

void createInertiaApp({
  title: (title) => {
    const appName =
      document.querySelector<HTMLMetaElement>('meta[name="application-name"]')?.content ||
      siteConfig.name;
    return title ? `${title} · ${appName}` : appName;
  },
  resolve: async (name) => {
    const load = pages[`./pages/${name}.tsx`];
    if (!load) throw new Error(`Halaman Inertia tidak ditemukan: resources/js/pages/${name}.tsx`);
    return (await load()).default;
  },
  layout: defaultLayout,
  setup({ el, App, props }) {
    createRoot(el).render(
      <TooltipProvider delayDuration={300}>
        <App {...props} />
        <Toaster position="top-right" richColors closeButton />
      </TooltipProvider>,
    );
  },
  progress: {
    color: "#2a78d6",
    delay: 250,
  },
});
