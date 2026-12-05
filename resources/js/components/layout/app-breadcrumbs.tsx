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

function humanize(segment: string): string {
  const text = decodeURIComponent(segment).replace(/[-_]+/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * "Group / Page / Sub-page" from the navigation config; path segments below a menu entry
 * (e.g. /users/5/edit) are humanized. The last crumb is the current page.
 */
function buildCrumbs(pathname: string): Crumb[] {
  const match = findNavItem(pathname);
  if (!match) {
    return pathname
      .split("/")
      .filter(Boolean)
      .map((segment) => ({ title: humanize(segment) }));
  }

  const { group, item } = match;
  const base = routePath(item.routeName);
  const crumbs: Crumb[] = [{ title: group.title }, { title: item.title, href: route(item.routeName) }];

  let href = base;
  for (const segment of pathname.slice(base.length).split("/").filter(Boolean)) {
    href = `${href}/${segment}`;
    crumbs.push({ title: humanize(segment), href });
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
