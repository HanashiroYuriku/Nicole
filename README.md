# Nicole

Starter template **Laravel + Inertia.js (tanpa SSR) + React + TypeScript + MySQL** yang siap
dideploy ke shared hosting cPanel: server produksi hanya butuh PHP dan MySQL, tanpa Node.js,
Redis, atau WebSocket.

UI diadaptasi dari template Sandrone (Next.js): design token, komponen shadcn/ui (`radix-nova`),
data table, dan layout. Cocok untuk aplikasi admin, POS/kasir, dan kiosk layar sentuh.

> **Status:** siap dipakai sebagai template (lima tahap selesai). Panduan deploy:
> [DEPLOYMENT_CPANEL.md](DEPLOYMENT_CPANEL.md). Konteks proyek: [NICOLE.md](NICOLE.md).

## Fitur

- **Login dengan username**, peran `admin`/`kasir`/`kiosk` (middleware `role:`), akun bisa
  dinonaktifkan dan langsung keluar dari semua perangkat. Pesan validasi dalam Bahasa Indonesia.
- **Modul Pengguna sebagai pola acuan:** FormRequest → Action (transaksi + log) → QueryService,
  dipakai bersama oleh halaman daftar dan ekspor Excel/PDF.
- **Log aktivitas:** siapa melakukan apa, kapan, dari IP mana, beserta perubahan datanya.
- **Contoh kiosk pemesanan:** perangkat kiosk login sekali dengan akun peran `kiosk` (hanya bisa
  membuka layar kiosk), pelanggan memesan tanpa login, kasir menerima pembayaran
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
| `kiosk` | Kiosk Seleniasync | Kiosk (satu akun per perangkat kiosk) |

Di lokal seeder juga membuat 12 produk contoh toko Seleniasync. Coba alurnya: masuk sebagai
`kiosk` dan pesan beberapa produk, lalu di browser lain (atau jendela privat) masuk sebagai `riku`
dan selesaikan pesanan di menu **Pesanan**.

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

## Database

Skema ditulis sebagai **migrasi Laravel** di `database/migrations/` (code first): migrasi adalah
satu-satunya sumber kebenaran, jadi perubahan tabel selalu lewat file migrasi baru, bukan diubah
langsung di phpMyAdmin. Uang disimpan sebagai **integer rupiah** (tanpa desimal). Kolom status/jenis
berupa string yang nilainya dijaga enum PHP di `app/Enums/`.

### ERD

```mermaid
erDiagram
    users ||--o{ orders : "memesan (placed_by, akun kiosk)"
    users ||--o{ orders : "menangani (handled_by, kasir)"
    users ||--o{ stock_movements : "mencatat"
    users ||--o{ activity_logs : "melakukan"
    users ||--o{ sessions : "login"
    products ||--o{ order_items : "dipesan"
    products ||--o{ stock_movements : "riwayat stok"
    orders ||--|{ order_items : "berisi"
    orders ||--o{ stock_movements : "penjualan / batal"

    users {
        bigint id PK
        string name
        string username UK "huruf kecil"
        string password
        string role "admin | kasir | kiosk"
        boolean is_active
        timestamp last_login_at
        string remember_token
        timestamps created_updated
    }
    products {
        bigint id PK
        string sku UK "mis. MKN-001"
        string name
        string category "makanan | minuman | merchandise | jasa"
        int price "rupiah"
        int stock "NULL = stok tidak dihitung"
        boolean is_active "tampil di kiosk"
        string image_path
        timestamps created_updated
    }
    orders {
        bigint id PK
        string number UK "Ymd-NNNN"
        string status "baru | selesai | batal"
        string payment_method "tunai | qris | kartu"
        int item_count
        int subtotal
        int tax
        int total
        int paid_amount "tunai: uang diterima"
        int change_amount "kembalian"
        decimal tax_rate "salinan saat dipesan"
        bigint placed_by FK "akun kiosk yang memesan"
        bigint handled_by FK "kasir, NULL = batal otomatis"
        timestamp handled_at
        timestamps created_updated
    }
    order_items {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        string name "salinan saat dipesan"
        int price "salinan saat dipesan"
        int quantity
        int line_total
    }
    stock_movements {
        bigint id PK
        bigint product_id FK
        string type "awal | penjualan | batal | penyesuaian"
        int quantity "+ masuk, - keluar"
        int stock_after "saldo setelah perubahan"
        bigint order_id FK "nullable"
        bigint user_id FK "nullable, NULL = sistem (batal otomatis)"
        string note
        timestamp created_at
    }
    activity_logs {
        bigint id PK
        bigint user_id FK "nullable"
        string action "mis. product.created"
        string subject_type "model yang diubah"
        bigint subject_id
        string description
        json properties "old/new (hanya yang berubah)"
        string ip_address
        timestamp created_at
    }
    sessions {
        string id PK
        bigint user_id "nullable"
        string ip_address
        text user_agent
        longtext payload
        int last_activity
    }
```

### Tabel

| Tabel | Isi | Catatan penting |
| --- | --- | --- |
| `users` | Akun staf (admin, kasir) dan perangkat kiosk | Tidak pernah dihapus, cukup `is_active = false` (riwayat menunjuk ke user) |
| `products` | Katalog kiosk | `stock` = saldo saat ini; `NULL` untuk jasa/produk yang stoknya tidak dihitung |
| `orders` | Pesanan dari kiosk | Status `baru` menahan stok sampai `selesai`/`batal`; tanpa kasir = batal otomatis |
| `order_items` | Baris pesanan | Menyimpan **salinan** nama dan harga, jadi pesanan lama tidak berubah saat produk diedit |
| `stock_movements` | Riwayat (ledger) stok | Hanya ditambah, tidak pernah diubah. `SUM(quantity)` per produk = `products.stock` |
| `activity_logs` | Log aktivitas | Siapa, kapan, dari IP mana, dan perubahan datanya |
| `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs` | Tabel bawaan Laravel | Driver `database` (cPanel tanpa Redis) |

### Aturan stok

`products.stock` adalah saldo yang diperbarui **dalam transaksi yang sama** dengan baris baru di
`stock_movements`, lewat satu jalur saja: `StockService::move()` (baris produk dikunci
`FOR UPDATE`). Tidak ada sinkronisasi berkala, jadi saldo tidak pernah tertinggal, dan halaman
tidak pernah menjumlahkan seluruh riwayat (indeks `(product_id, id)` untuk riwayat terbaru).
`php artisan stock:check` membandingkan saldo dengan total riwayat sebagai jaring pengaman.

| Kejadian | `type` | `quantity` |
| --- | --- | --- |
| Produk dibuat / hitung stok dinyalakan | `awal` | + stok awal |
| Checkout kiosk | `penjualan` | − jumlah dipesan |
| Pesanan dibatalkan kasir atau kedaluwarsa | `batal` | + jumlah dikembalikan |
| Barang masuk, rusak, selisih opname | `penyesuaian` | + atau −, keterangan wajib |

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

## Lisensi

[MIT](LICENSE).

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
