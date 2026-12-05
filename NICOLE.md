# NICOLE.md: konteks proyek untuk agen AI

Baca file ini dulu. Isinya cukup untuk melanjutkan pekerjaan tanpa memindai seluruh repo.
Perbarui bagian **Status** dan **Langkah berikutnya** setiap kali satu tahap selesai.

## Apa ini

Starter template **Laravel 12 + Inertia.js v3 (CSR, tanpa SSR) + React 19 + TypeScript + MySQL**
yang siap deploy di shared hosting **cPanel** (tanpa Node.js, Redis, atau WebSocket di server).
UI diadaptasi dari template Next.js milik user: **Sandrone** (`D:\Project\Template\Sandrone\sandrone`).
Template ini nanti dipakai untuk membangun aplikasi kiosk koperasi.

- Prototipe/PRD kiosk (hanya referensi, **jangan dibangun di template**):
  https://claude.ai/artifact/6PeVBvQcdFguHw6Y9wKPmx. Acuan FE tetap Sandrone.
- PRD menyebut server lokal LAN: kalau diakses via `http://` tanpa SSL, set `FORCE_HTTPS=false`.

## Aturan kerja dari user (wajib)

- Bahasa: balas dan tulis UI dalam **Bahasa Indonesia**. Tidak ada i18n.
- Kerja **bertahap**, berhenti untuk review di akhir tiap tahap (lihat Status).
- Pragmatis, hindari over-engineering. Tidak ada chart (Recharts/ChartCard sengaja dibuang).
- **Commit:** prefix `feat|fix|docs|del|chore|refactor|style|test|perf|build|ci`, pesan commit dalam
  **bahasa Inggris** (`fix(kiosk): hide exit button ...`). **Jangan pernah menambah `Co-Authored-By`** atau atribusi AI.
- **Nama contoh:** orang hanya *Hanashiro Yuriku*, *Yuriku*, atau *Riku*. Organisasi, perusahaan,
  atau toko: *Seleniasync*. Contoh seeder: admin `Hanashiro Yuriku` / `yuriku`, kasir `Riku` / `riku`.
- Login memakai **username** (bukan email). Role: `admin`, `kasir`.

## Status

| Tahap | Isi | Status |
| --- | --- | --- |
| 1 | Audit Sandrone, rencana, versi paket | Selesai |
| 2 | Core setup, adaptasi UI, 3 layout, hooks, pengaman 419/HTTPS/versi aset | **Selesai**, diverifikasi (tsc, build, 13 feature test, render di browser) |
| 3 | Auth username + `is_active`, RBAC, CRUD User (blueprint), Activity Log, ekspor Excel/PDF | Belum |
| 4 | Verifikasi akhir + `DEPLOYMENT_CPANEL.md` | Belum |

## Langkah berikutnya (Tahap 3)

1. Migrasi `users`: hapus `email`/`email_verified_at`, tambah `username` (unik), `role` (string,
   enum `App\Enums\UserRole`), `is_active` (bool, default true, index), `last_login_at`.
2. `App\Enums\UserRole` (backed enum, `label()`), middleware `role:admin,...` dan `active`
   (tolak login dan putuskan sesi berjalan jika `is_active=false`). Alias di `bootstrap/app.php`.
3. Auth: `LoginController` + `LoginRequest` (rate limit), logout (POST, route `logout`),
   `ProfileController` (edit nama), `PasswordController` (ubah kata sandi). Halaman `pages/auth/*`.
   `nav-user.tsx` sudah memanggil route `logout` dan `profile.edit` (jika ada).
4. Modul User (pola acuan semua modul): `UserController` tipis, `FormRequest` terpisah,
   `app/Actions/Users/*` dengan `DB::transaction()`, `UserQueryService` (search `q`, filter
   `role`/`status`, `date_from`/`date_to`, sort whitelist, paginate + `withQueryString`),
   controller mengirim prop `filters` balik. Reset password + toggle aktif (soft-disable, tanpa hapus).
   FE: `useTableQuery` + `useDataTable` + `DataTableToolbar` + `DateRangeFilter`.
5. `activity_logs` + `ActivityLogService::log(action, model, old, new)`; halaman daftar log.
6. Ekspor: `maatwebsite/excel` ^3.1 (xlsx) + `barryvdh/laravel-dompdf` ^3.1 (PDF), terhubung ke
   filter aktif lewat `<DownloadButton params={state.query}>`.
7. Tambah `lang/id/validation.php` (pesan validasi Indonesia), seeder admin + kasir.
8. Lindungi `/dashboard` dengan `auth` + `active`. Kiosk pelanggan tetap publik (PRD).
   Tambah menu Users/Activity Log di `config/navigation.ts` dengan `roles: ["admin"]`.
9. Jalankan `composer types:routes` setelah menambah route.

## Lingkungan lokal (Windows + Laragon)

- PHP: `C:\laragon\bin\php\php-8.3.37-Win32-vs16-x64\php.exe` (ekstensi `zip` sudah diaktifkan).
- Composer: `php C:\laragon\bin\composer\composer.phar`. MySQL 8.4 root tanpa password, DB `nicole`.
- Jika `php`/`composer` tidak ada di PATH shell, pakai path lengkap di atas.
- `composer.json` mengunci `config.platform.php = 8.2.0` supaya lock tetap kompatibel dengan server PHP 8.2.
- Proyek di `D:\Project\Template\Nicole` (bukan `C:\laragon\www`): jalankan `composer dev`, buka `http://localhost:8000`.

## Perintah

```bash
composer dev            # artisan serve + vite (pakai @viteReactRefresh, sudah ada di blade)
npm run typecheck       # tsc --noEmit
npm run build           # public/build/ (yang diunggah ke cPanel)
php artisan test        # SQLite in-memory (phpunit.xml)
composer types:routes   # resources/js/types/ziggy.d.ts setelah route berubah
```

Verifikasi sebelum menyatakan selesai: `npm run typecheck`, `npm run build`, `php artisan test`.

## Versi terkunci (dicek di npm/Packagist 2026-12-05)

Laravel ^12 (PHP ^8.2), inertia-laravel ^3.8, ziggy ^2.7, `@inertiajs/react` ^3.11, React 19.3,
Vite 8 (rolldown), laravel-vite-plugin ^3.2, Tailwind 4.3, TypeScript ~6.0.
Semua paket juga mendukung Laravel 13. Laravel 13 butuh PHP 8.3; upgrade = ubah constraint.
Ekspor (Tahap 3): maatwebsite/excel 3.1 (bukan 4.x / openspout 4+, keduanya butuh PHP 8.3).

## Peta kode

```text
app/Http/Middleware/HandleInertiaRequests.php  share app/auth.user, version()=hash manifest, bridge flash session→Inertia
app/Http/Middleware/TrustProxies.php           proxies dari config('starter.trusted_proxies')
app/Http/Controllers/KeepAliveController.php   GET /keep-alive → csrf_token baru, no-store
app/Http/Controllers/MediaController.php       GET /media/{path} (routes/media.php, tanpa grup web)
app/Support/MediaUrl.php                       URL file upload; pakai ini, bukan Storage::url()
bootstrap/app.php                              419→back()->with('warning'), halaman error Inertia, TrustProxies
config/starter.php                             force_https, trusted_proxies, media.serve_mode
config/inertia.php                             SSR dimatikan (default paket = aktif!)
resources/views/app.blade.php                  @routes, @viteReactRefresh, @vite(app.tsx + halaman), skrip tema
resources/css/app.css, print.css               token Sandrone; print.css = struk thermal
resources/js/app.tsx                           layout default per folder: auth/*→Auth, kiosk/*→Kiosk, error→none, lain→App
resources/js/lib/session-guard.ts              toast flash, 419 fallback (reload), network error
resources/js/components/data-table/use-table-query.ts  state list di URL, router.get + only
resources/js/hooks/use-polling.ts              router.reload({only}), jeda saat tab hidden
resources/js/config/navigation.ts              menu (routeName + roles)
resources/js/types/index.d.ts, global.d.ts     User, PageProps, PaginatedData<T>, FlashMessage, FilterParams
tests/Feature/CoreSafeguardsTest.php           13 test pengaman Tahap 2
```

## Konvensi

- Controller tipis → FormRequest → Service/Action (`DB::transaction()` untuk mutasi penting) →
  `Inertia::render()` / redirect / download.
- Flash: `return back()->with('success'|'error'|'warning'|'info', '...')` → toast.
- List: query param `q, sort (-field), page, per_page, date_from, date_to` + filter modul
  (dipisah koma). Controller mengembalikan prop `filters` hasil baca server.
- Prop yang dipolling dikirim sebagai closure (`fn () => ...`) agar partial reload murah.
- Unduhan file: **selalu** `<DownloadButton>` / `downloadFile()` (tag `<a>`), jangan Inertia.
- Komponen `components/ui/*` = shadcn `radix-nova`, boleh diedit langsung. Ikon: lucide.
- Format angka/tanggal: `lib/utils.ts` (`id-ID`, `Asia/Jakarta`).

## Jebakan yang sudah ditemukan

- `@viteReactRefresh` wajib di blade; tanpanya `npm run dev` hanya menampilkan layar kosong.
- Inertia v3: SSR aktif secara default; flash bawaan (`page.flash`, event `flash`) dipakai
  karena tidak tersimpan di history; event `httpException` bisa dibatalkan dengan `return false`;
  `router.reload()` selalu async + preserve state/scroll; XHR bawaan membaca cookie `XSRF-TOKEN`.
- `env()` di luar folder config bernilai null setelah `config:cache`: baca lewat `config()`.
- `print.css` tidak berada di layer Tailwind, jadi mengalahkan utilitas. Efek kertas struk
  ada di pembungkus luar, bukan di `[data-print-root]`.
- `useTableQuery`: satu perubahan = satu `router.get` (beberapa visit berurutan saling membatalkan).
- `DownloadButton`: `href` jangan dihapus saat diklik (bisa membatalkan unduhan).
- Halaman `error` tanpa layout/shared props (404 route tidak melewati middleware Inertia).
- Kiosk tanpa login (pelanggan) menyembunyikan tombol keluar ke dasbor.
