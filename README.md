# Nicole

Starter template **Laravel + Inertia.js (tanpa SSR) + React + TypeScript + MySQL** yang siap
dideploy ke shared hosting cPanel: server produksi hanya butuh PHP dan MySQL, tanpa Node.js,
Redis, atau WebSocket.

UI diadaptasi dari template Sandrone (Next.js): design token, komponen shadcn/ui (`radix-nova`),
data table, dan layout. Cocok untuk aplikasi admin, POS/kasir, dan kiosk layar sentuh.

> **Status:** siap dipakai sebagai template (lima tahap selesai). Panduan deploy:
> [DEPLOYMENT_CPANEL.md](DEPLOYMENT_CPANEL.md). Konteks proyek: [NICOLE.md](NICOLE.md).

## Fitur

- **Login dengan username**, peran `admin`/`kasir` (middleware `role:`), akun bisa
  dinonaktifkan dan langsung keluar dari semua perangkat. Pesan validasi dalam Bahasa Indonesia.
- **Modul Pengguna sebagai pola acuan:** FormRequest → Action (transaksi + log) → QueryService,
  dipakai bersama oleh halaman daftar dan ekspor Excel/PDF.
- **Log aktivitas:** siapa melakukan apa, kapan, dari IP mana, beserta perubahan datanya.
- **Contoh kiosk pemesanan:** pelanggan memesan di kiosk tanpa login, kasir menerima pembayaran
  lalu menandai pesanan selesai atau membatalkannya (stok kembali). Harga, pajak, dan stok dihitung
  ulang di server dalam transaksi. Dilengkapi modul Produk (gambar, stok, ekspor) dan struk.
- **Stok dengan riwayat:** setiap perubahan (stok awal, penjualan, batal, penyesuaian) tercatat
  di `stock_movements`; pesanan yang tidak dibayar batal otomatis dan stoknya kembali.
- **Tiga layout:** `AppLayout` (sidebar, header, palet perintah Ctrl+K, toast), `AuthLayout`,
  dan `KioskLayout` (layar penuh, target sentuh besar, sesi dijaga tetap hidup).
- **Data table server-side:** pencarian, filter, rentang tanggal, sorting, dan paginasi tersimpan
  di URL (bisa di-bookmark).
- **Polling sebagai pengganti WebSocket:** `usePolling` memuat ulang props tertentu dan berhenti
  saat tab tidak aktif.
- **Struk thermal 58/80 mm:** `ThermalReceiptLayout` mencetak struk saja, tanpa elemen dasbor.
- **Pengaman untuk shared hosting:** pemulihan error 419 (sesi kedaluwarsa), `https` dipaksa di
  belakang proxy, versi aset dari `manifest.json`, dan penyajian file upload tanpa `symlink()`.
- **Unduhan aman:** `DownloadButton` untuk Excel/PDF yang membawa filter aktif.

## Stack

| Lapisan | Versi |
| --- | --- |
| PHP | ^8.3 (Laravel 13) |
| Backend | Laravel ^13, `inertiajs/inertia-laravel` ^3.8, `tightenco/ziggy` ^2.7 |
| Frontend | React 19, TypeScript 6 (`strict`), Vite 8, Tailwind CSS 4, `@inertiajs/react` ^3.11 |
| Database | MySQL / MariaDB. Session, cache, dan queue memakai driver `database` |

## Setup lokal

Butuh PHP 8.3+ (ekstensi `zip`, `gd`, `fileinfo`, `xml`, `mbstring`, `pdo_mysql`, `bcmath`),
Composer, MySQL, dan Node.js 20.19+. Di Windows, Laragon sudah menyediakan semuanya.

```bash
composer install
cp .env.example .env          # isi DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan key:generate
php artisan migrate --seed
npm install
composer dev                  # php artisan serve + vite, buka http://localhost:8000
```

Akun contoh dari seeder (kata sandi `password`, segera ganti di server sungguhan):

| Username | Nama | Peran |
| --- | --- | --- |
| `yuriku` | Hanashiro Yuriku | Admin |
| `riku` | Riku | Kasir |

Di lokal seeder juga membuat 12 produk contoh toko Seleniasync. Coba alurnya: buka `/kiosk`,
pesan beberapa produk, lalu masuk sebagai `riku` dan selesaikan pesanan di menu **Pesanan**.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `composer dev` | Server PHP + Vite dev server |
| `npm run build` | Build aset ke `public/build/` (folder yang diunggah ke cPanel) |
| `npm run typecheck` | `tsc --noEmit` |
| `php artisan test` | Feature test (SQLite in-memory) |
| `composer types:routes` | Buat ulang tipe route Ziggy setelah menambah route |
| `composer release` | ZIP siap unggah ke cPanel (kode + `vendor/` production + `public/build/`) |

## Deploy

Server produksi tidak butuh Node.js, Composer, atau SSH. `composer release` di laptop
menghasilkan satu ZIP; unggah ke cPanel, ekstrak, isi `.env`, jalankan migrasi. Langkah lengkap,
termasuk server lokal LAN tanpa SSL dan daftar masalah umum, ada di
[DEPLOYMENT_CPANEL.md](DEPLOYMENT_CPANEL.md).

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
  `downloadFile()`, yaitu tag `<a href>` biasa. Jangan pakai `<Link>` atau `router.get()` Inertia.
- **Polling** menggantikan WebSocket: `usePolling({ only: ["prop"] })`. Di controller, kirim prop
  yang dipolling sebagai closure (`'prop' => fn () => ...`).
- **File upload** dibuat URL-nya dengan `App\Support\MediaUrl::for($path)`, bukan
  `Storage::url()`, supaya tetap jalan di hosting yang memblokir `symlink()` (`MEDIA_SERVE_MODE`).
- **Flash:** `return back()->with('success', '...')` tampil sebagai toast.
- **Konfigurasi** dibaca lewat `config()` (lihat `config/starter.php`), bukan `env()` di luar
  folder config, agar tetap jalan setelah `php artisan config:cache`.

## Untuk agen AI

Konteks proyek, keputusan, status, dan konvensi ada di [NICOLE.md](NICOLE.md).
`CLAUDE.md` dan `AGENTS.md` hanya mengarah ke file tersebut.

## Credits & Acknowledgements

- **Hanashiro Yuriku | Dionisius Geovanni Caesario**
- **Claude Code** - _AI Pair Programmer_
  Adapted the Sandrone UI to Laravel + Inertia and implemented the template's core: layouts,
  server-side data table, polling, thermal receipt printing and the shared-hosting safeguards,
  verifying every stage with type checks, builds, feature tests and in-browser rendering.
- **Gemini** - _AI Pair Programmer_
  Served as a technical consultant and coding assistant, providing architectural insights and
  collaborative debugging throughout the development journey.

  **Disclaimer:** _The name Nicole used in this template is inspired by a character from Genshin
  Impact. This project is open-source, purely for personal/educational purposes, and is not
  affiliated with, endorsed, or sponsored by HoYoverse/Cognosphere._
