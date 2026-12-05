import type { ReactNode } from "react";

import { Brand } from "@/components/layout/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";

/**
 * Clean, centered frame for signing in and changing a password. Pages render their own card:
 *
 *   <Card><CardHeader><CardTitle>Masuk</CardTitle>…</CardHeader>…</Card>
 *
 * The default layout for pages under `pages/auth/` (see app.tsx).
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted/40 p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <Brand className="text-lg" />
      <main className="w-full max-w-sm">{children}</main>
    </div>
  );
}
