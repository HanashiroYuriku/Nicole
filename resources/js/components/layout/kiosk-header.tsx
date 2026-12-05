import { Link, usePage } from "@inertiajs/react";
import {
  ArrowLeftIcon,
  LogOutIcon,
  MaximizeIcon,
  MinimizeIcon,
  WifiIcon,
  WifiOffIcon,
} from "lucide-react";

import { Brand } from "@/components/layout/brand";
import { logout } from "@/components/layout/nav-user";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { useNow } from "@/hooks/use-now";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { ROLE_LABELS } from "@/lib/roles";
import { cn, formatDate, getInitials } from "@/lib/utils";

function ConnectionBadge() {
  const online = useOnlineStatus();
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-8 gap-1.5 px-3 text-sm",
        online ? "border-success/40 text-success" : "border-destructive/40 text-destructive",
      )}
      role="status"
      aria-live="polite"
    >
      {online ? <WifiIcon aria-hidden /> : <WifiOffIcon aria-hidden />}
      {online ? "Online" : "Offline"}
    </Badge>
  );
}

function Clock() {
  const now = useNow();
  return (
    <time
      className="hidden text-sm text-muted-foreground tabular-nums sm:block"
      dateTime={now === null ? undefined : new Date(now).toISOString()}
    >
      {now === null
        ? " "
        : formatDate(now, { weekday: "short", hour: "2-digit", minute: "2-digit" })}
    </time>
  );
}

interface KioskHeaderProps {
  /** Back button target (e.g. the dashboard). Null hides it: the kiosk is all the user sees. */
  exitHref: string | null;
}

/** Status bar of the kiosk shell: connectivity, clock, cashier, fullscreen and exit. */
export function KioskHeader({ exitHref }: KioskHeaderProps) {
  const user = usePage().props.auth.user;
  const { isFullscreen, isSupported, toggle } = useFullscreen();

  return (
    <header className="no-print flex h-16 shrink-0 items-center gap-3 border-b bg-background px-4 sm:px-6">
      {exitHref ? (
        <Button
          asChild
          variant="ghost"
          size="icon-lg"
          className="touch-target"
          aria-label="Keluar dari kiosk"
        >
          <Link href={exitHref}>
            <ArrowLeftIcon />
          </Link>
        </Button>
      ) : null}
      <Brand />

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <Clock />
        <ConnectionBadge />
        {user ? (
          <span className="hidden items-center gap-2 lg:flex">
            <Avatar className="size-8">
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <span className="text-sm leading-tight">
              <span className="block font-medium">{user.name}</span>
              <span className="block text-xs text-muted-foreground">
                {ROLE_LABELS[user.role] ?? user.role}
              </span>
            </span>
          </span>
        ) : null}
        <ThemeToggle className="touch-target" />
        {isSupported ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="touch-target"
            onClick={() => void toggle()}
            aria-label={isFullscreen ? "Keluar dari layar penuh" : "Layar penuh"}
            aria-pressed={isFullscreen}
          >
            {isFullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
          </Button>
        ) : null}
        {/* A kiosk device has no sign-out a customer could press: an admin signs it out by
            deactivating the account or resetting its password (Pengguna). */}
        {user && !exitHref && user.role !== "kiosk" ? (
          <Button type="button" variant="outline" size="lg" className="touch-target" onClick={logout}>
            <LogOutIcon aria-hidden />
            <span className="hidden sm:inline">Keluar</span>
          </Button>
        ) : null}
      </div>
    </header>
  );
}
