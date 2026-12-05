import { Fragment, useMemo } from "react";
import { Link, usePage } from "@inertiajs/react";
import { route } from "ziggy-js";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { findNavItem, pathOf, routePath } from "@/config/navigation";

interface Crumb {
  title: string;
  href?: string;
}

/** Titles for common path segments (resource routes and pages outside the menu). */
const SEGMENT_TITLES: Record<string, string> = {
  create: "Tambah",
  edit: "Ubah",
  profile: "Profil",
};

/** Record ids (numbers, UUIDs) say nothing to the user and have no page of their own. */
function isIdSegment(segment: string): boolean {
  return /^\d+$/.test(segment) || /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(segment);
}

function humanize(segment: string): string {
  const known = SEGMENT_TITLES[segment];
  if (known) return known;
  const text = decodeURIComponent(segment).replace(/[-_]+/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * "Group / Page / Sub-page" from the navigation config; path segments below a menu entry
 * (e.g. /users/5/edit → "Ubah") are titled with SEGMENT_TITLES or humanized, and ids are
 * skipped. Only the menu entry links back: deeper paths may have no page (/users/5).
 */
function buildCrumbs(pathname: string): Crumb[] {
  const match = findNavItem(pathname);
  if (!match) {
    return pathname
      .split("/")
      .filter((segment) => segment && !isIdSegment(segment))
      .map((segment) => ({ title: humanize(segment) }));
  }

  const { group, item } = match;
  const base = routePath(item.routeName);
  const crumbs: Crumb[] = [{ title: group.title }, { title: item.title, href: route(item.routeName) }];

  for (const segment of pathname.slice(base.length).split("/").filter(Boolean)) {
    if (!isIdSegment(segment)) crumbs.push({ title: humanize(segment) });
  }
  return crumbs;
}

export function AppBreadcrumbs() {
  const { url } = usePage();
  const pathname = pathOf(url);
  const crumbs = useMemo(() => buildCrumbs(pathname), [pathname]);

  return (
    <Breadcrumb aria-label="Navigasi jejak">
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <Fragment key={`${crumb.title}-${index}`}>
              {/* Only the last crumb is shown on small screens. */}
              <BreadcrumbItem className={isLast ? undefined : "hidden md:block"}>
                {isLast ? (
                  <BreadcrumbPage>{crumb.title}</BreadcrumbPage>
                ) : crumb.href ? (
                  <BreadcrumbLink asChild>
                    <Link href={crumb.href}>{crumb.title}</Link>
                  </BreadcrumbLink>
                ) : (
                  <span>{crumb.title}</span>
                )}
              </BreadcrumbItem>
              {isLast ? null : <BreadcrumbSeparator className="hidden md:block" />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
