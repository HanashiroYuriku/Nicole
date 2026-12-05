import { router } from "@inertiajs/react";
import type { Method, VisitOptions } from "@inertiajs/core";

/**
 * An Inertia visit as a promise: resolves on success, rejects on validation errors, a
 * server error or a cancelled visit. Made for ConfirmDialog, which keeps its spinner until
 * the promise settles and stays open on failure:
 *
 *   <ConfirmDialog onConfirm={() => visit(route("users.toggle", user.id), { method: "patch" })} />
 */
export function visit(
  url: string,
  options: Omit<VisitOptions, "method"> & { method?: Method } = {},
): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    router.visit(url, {
      preserveScroll: true,
      ...options,
      onSuccess: (page) => {
        settled = true;
        options.onSuccess?.(page);
        resolve();
      },
      onError: (errors) => {
        settled = true;
        options.onError?.(errors);
        reject(errors);
      },
      onFinish: (activeVisit) => {
        options.onFinish?.(activeVisit);
        if (!settled) reject(new Error("Permintaan tidak selesai."));
      },
    });
  });
}
