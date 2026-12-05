import type { ReactNode } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { CommandPalette } from "@/components/layout/command-palette";
import { SiteHeader } from "@/components/layout/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { usePersistedState } from "@/hooks/use-persisted-state";

/**
 * The dashboard frame: collapsible sidebar (state remembered per browser), topbar with
 * breadcrumbs, Cmd/Ctrl+K palette and the user menu. On mobile the sidebar becomes a drawer.
 * Flash messages appear as toasts (see lib/session-guard.ts), whatever the layout.
 *
 * The default layout for every page outside `auth/` and `kiosk/` (see app.tsx). It is a
 * persistent layout: it stays mounted between visits, so the sidebar keeps its scroll.
 */
export function AppLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = usePersistedState<boolean>("app-sidebar-open", true);

  return (
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <AppSidebar />
      <SidebarInset>
        <SiteHeader />
        <main className="flex flex-1 flex-col gap-6 p-4 md:p-6">{children}</main>
      </SidebarInset>
      <CommandPalette />
    </SidebarProvider>
  );
}
