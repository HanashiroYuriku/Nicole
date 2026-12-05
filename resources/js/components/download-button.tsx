import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { DownloadIcon, LoaderCircleIcon, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { withQuery, type QueryValue } from "@/lib/url";

interface DownloadButtonProps
  extends Omit<ComponentProps<typeof Button>, "asChild" | "onClick" | "children"> {
  /** The download route, e.g. `route("users.export", { format: "xlsx" })`. */
  href: string;
  /**
   * Query params to send along, usually the active list filters (`state.query` from
   * useTableQuery) so the file matches what is on screen. Empty values are dropped.
   */
  params?: Record<string, QueryValue>;
  children?: ReactNode;
  icon?: LucideIcon;
  /**
   * Open in a new tab: for PDFs shown inline and printable HTML views. Downloads sent
   * with `Content-Disposition: attachment` don't need it.
   */
  newTab?: boolean;
  /** How long the button stays disabled after a click, against double downloads. */
  cooldownMs?: number;
}

/**
 * Link-styled button for file downloads (Excel, PDF) and native print views.
 *
 * It is a plain `<a href>`, on purpose: Inertia's <Link> and router.get() expect a page
 * response and would show the file's bytes in an error dialog. A real navigation lets the
 * browser handle the file, and the current page stays as it is.
 *
 *   <DownloadButton href={route("users.export", { format: "xlsx" })} params={state.query}>
 *     Excel
 *   </DownloadButton>
 */
export function DownloadButton({
  href,
  params,
  children = "Unduh",
  icon: Icon = DownloadIcon,
  newTab = false,
  cooldownMs = 3000,
  variant = "outline",
  size = "sm",
  disabled,
  ...props
}: DownloadButtonProps) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => setBusy(false), cooldownMs);
    return () => window.clearTimeout(timer);
  }, [busy, cooldownMs]);

  const url = withQuery(href, params);
  const inactive = disabled || busy;

  return (
    <Button variant={variant} size={size} asChild {...props}>
      <a
        // Keep href while busy: removing it during the click could cancel the download.
        href={disabled ? undefined : url}
        target={newTab ? "_blank" : undefined}
        rel={newTab ? "noopener" : undefined}
        aria-disabled={inactive || undefined}
        aria-busy={busy || undefined}
        className={inactive ? "opacity-50" : undefined}
        onClick={(event) => {
          if (inactive) {
            event.preventDefault();
            return;
          }
          setBusy(true);
        }}
      >
        {busy ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <Icon aria-hidden />}
        {children}
      </a>
    </Button>
  );
}
