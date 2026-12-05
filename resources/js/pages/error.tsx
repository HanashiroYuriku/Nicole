import { Head } from "@inertiajs/react";
import {
  CircleSlashIcon,
  FileQuestionMarkIcon,
  HouseIcon,
  ServerCrashIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

const MESSAGES: Record<number, { title: string; description: string; icon: LucideIcon }> = {
  403: {
    title: "Anda tidak punya akses ke halaman ini",
    description: "Minta administrator memberikan akses yang diperlukan.",
    icon: CircleSlashIcon,
  },
  404: {
    title: "Halaman tidak ditemukan",
    description: "Halaman yang Anda cari tidak ada atau sudah dipindahkan.",
    icon: FileQuestionMarkIcon,
  },
  500: {
    title: "Terjadi kesalahan",
    description: "Terjadi kesalahan di server. Coba lagi sebentar lagi.",
    icon: ServerCrashIcon,
  },
  503: {
    title: "Sedang dalam pemeliharaan",
    description: "Aplikasi sedang diperbarui. Silakan kembali beberapa saat lagi.",
    icon: WrenchIcon,
  },
};

/**
 * Error page rendered by bootstrap/app.php for 403/404/500/503 when APP_DEBUG is off. It
 * uses no layout and no shared props: on a 404 for an unknown URL the Inertia middleware
 * never ran, so `auth` and the other shared props are missing.
 */
export default function ErrorPage({ status }: { status: number }) {
  const message = MESSAGES[status] ?? MESSAGES[500]!;
  const Icon = message.icon;

  return (
    <>
      <Head title={message.title} />
      <main className="flex min-h-svh items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Icon />
            </EmptyMedia>
            <EmptyTitle>{message.title}</EmptyTitle>
            <EmptyDescription>
              {message.description} <span className="text-muted-foreground">({status})</span>
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {/* A full page load: the error page may lack the Inertia version/state. */}
            <Button asChild>
              <a href="/">
                <HouseIcon aria-hidden />
                Ke beranda
              </a>
            </Button>
          </EmptyContent>
        </Empty>
      </main>
    </>
  );
}
