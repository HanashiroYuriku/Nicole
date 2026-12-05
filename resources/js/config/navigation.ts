import {
  HistoryIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MonitorIcon,
  PackageIcon,
  ReceiptTextIcon,
  UsersIcon,
} from "lucide-react";
import { route } from "ziggy-js";

import type { User, UserRole } from "@/types";

export interface NavItem {
  title: string;
  /** Laravel route name; the href is built with Ziggy's route(). */
  routeName: string;
  icon: LucideIcon;
  /** Line shown in the command palette. */
  description?: string;
  /** Extra search terms for the command palette. */
  keywords?: readonly string[];
  /**
   * Roles that see this entry; omit for every signed-in user. This only hides the link:
   * the route must still be protected with the `role:` middleware.
   */
  roles?: readonly UserRole[];
}

export interface NavGroup {
  title: string;
  items: readonly NavItem[];
}

/**
 * The app menu. The sidebar, breadcrumbs and command palette all read from here, so adding
 * a page usually means adding one entry (plus its route).
 */
export const navigation: readonly NavGroup[] = [
  {
    title: "Ringkasan",
    items: [
      {
        title: "Dasbor",
        routeName: "dashboard",
        icon: LayoutDashboardIcon,
        description: "Ringkasan dan status sistem",
        keywords: ["home", "beranda", "dashboard"],
      },
    ],
  },
  {
    title: "Operasional",
    items: [
      {
        title: "Kiosk",
        routeName: "kiosk.index",
        icon: MonitorIcon,
        description: "Buka layar kiosk",
        keywords: ["pos", "pesan", "layar", "self order"],
      },
      {
        title: "Pesanan",
        routeName: "orders.index",
        icon: ReceiptTextIcon,
        description: "Antrean pesanan kiosk: selesaikan atau batalkan",
        keywords: ["order", "transaksi", "kasir", "bayar", "struk"],
      },
      {
        title: "Produk",
        routeName: "products.index",
        icon: PackageIcon,
        description: "Katalog, harga, dan stok",
        keywords: ["barang", "item", "harga", "stok", "katalog"],
        roles: ["admin"],
      },
    ],
  },
  {
    title: "Administrasi",
    items: [
      {
        title: "Pengguna",
        routeName: "users.index",
        icon: UsersIcon,
        description: "Kelola akun, peran, dan status",
        keywords: ["user", "akun", "admin", "kasir", "kata sandi"],
        roles: ["admin"],
      },
      {
        title: "Log aktivitas",
        routeName: "activity-logs.index",
        icon: HistoryIcon,
        description: "Jejak masuk dan perubahan data",
        keywords: ["audit", "riwayat", "log"],
        roles: ["admin"],
      },
    ],
  },
];

export function canSee(item: NavItem, user: User | null): boolean {
  if (!item.roles) return true;
  return user !== null && item.roles.includes(user.role);
}

/** Groups and items the user may see; empty groups are dropped. */
export function filterNavigation(groups: readonly NavGroup[], user: User | null): NavGroup[] {
  return groups
    .map((group) => ({ ...group, items: group.items.filter((item) => canSee(item, user)) }))
    .filter((group) => group.items.length > 0);
}

/** Path of a named route ("/kiosk"), for matching against the current URL. */
export function routePath(routeName: string): string {
  return new URL(route(routeName), window.location.origin).pathname.replace(/\/+$/, "") || "/";
}

/** Path part of Inertia's `page.url` ("/users?page=2" → "/users"). */
export function pathOf(url: string): string {
  return new URL(url, window.location.origin).pathname.replace(/\/+$/, "") || "/";
}

function matchesPath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  return matchesPath(pathname, routePath(item.routeName));
}

/** The menu entry for the current path, preferring the most specific one. */
export function findNavItem(pathname: string): { group: NavGroup; item: NavItem } | undefined {
  let best: { group: NavGroup; item: NavItem; length: number } | undefined;
  for (const group of navigation) {
    for (const item of group.items) {
      const href = routePath(item.routeName);
      if (matchesPath(pathname, href) && href.length > (best?.length ?? -1)) {
        best = { group, item, length: href.length };
      }
    }
  }
  return best;
}
