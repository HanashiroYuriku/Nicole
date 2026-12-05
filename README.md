# Nicole

Starter template Laravel + Inertia.js (tanpa SSR) + React + TypeScript + MySQL, siap
dideploy ke shared hosting cPanel tanpa Node.js, Redis, atau WebSocket di server.

UI diadaptasi dari template Sandrone (Next.js): design token, komponen shadcn/ui
(`radix-nova`), data table, dan layout.

## Stack

| Lapisan | Versi |
| --- | --- |
| PHP | ^8.2 (Laravel 12). Semua paket juga mendukung Laravel 13 / PHP 8.3+ |
| Laravel | ^12 + `inertiajs/inertia-laravel` ^3.8 + `tightenco/ziggy` ^2.7 |
| Frontend | React 19, TypeScript 6 (`strict`), Vite 8, Tailwind CSS 4, `@inertiajs/react` ^3.11 |
| Database | MySQL / MariaDB. Session, cache dan queue memakai driver `database` |

## Setup lokal

Butuh PHP 8.2+, Composer, MySQL dan Node.js 20.19+ (mis. Laragon di Windows).

```bash
composer install
cp .env.example .env          # isi DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan key:generate
php artisan migrate
npm install
composer dev                  # php artisan serve + vite
```

Setelah menambah atau mengubah route, buat ulang tipe route untuk `route()` di TypeScript:

```bash
composer types:routes         # resources/js/types/ziggy.d.ts
```

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run build` | Build aset ke `public/build/` (yang diunggah ke cPanel) |
| `npm run typecheck` | `tsc --noEmit` |
| `php artisan test` | Feature test |

## Struktur frontend (`resources/js`)

```text
app.tsx                 Entry: layout default per folder halaman, toast flash, penanganan 419
pages/                  Halaman Inertia (auth/* → AuthLayout, kiosk/* → KioskLayout, lainnya → AppLayout)
layouts/                AppLayout, AuthLayout, KioskLayout
components/ui/          Primitif shadcn/ui (diedit langsung)
components/data-table/  TanStack Table server-side + useTableQuery (state di URL)
components/form/        Pembungkus field untuk useForm Inertia
components/             DownloadButton, DateRangeFilter, ThermalReceiptLayout
hooks/                  usePolling, useKeepAlive, useTheme, …
lib/                    utils, session-guard (flash + 419), csrf, url, visit
types/                  User, PageProps, PaginatedData<T>, FlashMessage, FilterParams
```

## Aturan penting

- **Unduhan file** (Excel, PDF, halaman print) selalu lewat `<DownloadButton>` atau
  `downloadFile()`: tag `<a href>` biasa. Jangan pakai `<Link>` atau `router.get()` Inertia.
- **Polling** menggantikan WebSocket: `usePolling({ only: ["prop"] })`. Di controller, kirim prop
  yang dipolling sebagai closure (`'prop' => fn () => ...`).
- **File upload** dibuat URL-nya dengan `App\Support\MediaUrl::for($path)`, tidak memakai
  `Storage::url()`, supaya tetap jalan di hosting yang memblokir `symlink()`
  (`MEDIA_SERVE_MODE`).
- **Flash**: `return back()->with('success', '...')` tampil sebagai toast.
