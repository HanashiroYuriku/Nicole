import { useCallback, type ReactNode } from "react";
import { router, usePage } from "@inertiajs/react";
import { route } from "ziggy-js";

import { KioskHeader } from "@/components/layout/kiosk-header";
import { useKeepAlive } from "@/hooks/use-keep-alive";
import type { KeepAliveResponse } from "@/lib/csrf";

interface KioskLayoutProps {
  children: ReactNode;
  /**
   * Status bar with clock, connection, cashier and fullscreen. Turn it off for public
   * screens (queue board, customer display):
   *
   *   Page.layout = (page) => <KioskLayout header={false}>{page}</KioskLayout>;
   */
  header?: boolean;
  /**
   * Back button target. Defaults to the dashboard for signed-in admins. Hidden for the
   * `kasir` role (they get a sign-out button) and on a public kiosk with no one signed in.
   */
  exitHref?: string | null;
  /** Session keep-alive period. Default 30 minutes. */
  keepAliveMs?: number;
}

/**
 * Fullscreen, touch-friendly shell without the admin sidebar, for kiosk/POS and public
 * screens. `data-touch` raises hit targets and row heights for everything inside (app.css).
 *
 * Screens like these stay open for hours, so the layout pings /keep-alive every 30
 * minutes: the session and its CSRF token never expire and the next submit never fails
 * with 419. If the ping finds the session gone (signed out elsewhere, account disabled), the
 * page reloads and the server sends it to the login page.
 *
 * The default layout for pages under `pages/kiosk/` (see app.tsx). Persistent: the
 * keep-alive timer is not restarted by navigation inside the kiosk.
 */
export function KioskLayout({ children, header = true, exitHref, keepAliveMs }: KioskLayoutProps) {
  const user = usePage().props.auth.user;
  const signedIn = user !== null;

  const onPing = useCallback(
    (response: KeepAliveResponse) => {
      if (signedIn && !response.authenticated) router.reload();
    },
    [signedIn],
  );
  useKeepAlive({ intervalMs: keepAliveMs, onPing });

  // Public kiosk (no one signed in, e.g. a self-service screen): no way out to the admin.
  const resolvedExit =
    exitHref !== undefined
      ? exitHref
      : user === null || user.role === "kasir"
        ? null
        : route("dashboard");

  return (
    <div data-touch className="flex h-dvh flex-col overflow-hidden bg-background">
      {header ? <KioskHeader exitHref={resolvedExit} /> : null}
      <main className="min-h-0 flex-1 overflow-auto">{children}</main>
    </div>
  );
}
