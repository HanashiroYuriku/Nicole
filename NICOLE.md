# NICOLE.md: konteks proyek untuk agen AI

Baca file ini dulu. Isinya cukup untuk melanjutkan pekerjaan tanpa memindai seluruh repo.
Perbarui bagian **Status** dan **Langkah berikutnya** setiap kali satu tahap selesai.

## Apa ini

Starter template **Laravel 13 + Inertia.js v3 (CSR, tanpa SSR) + React 19 + TypeScript + MySQL**
yang siap deploy di shared hosting **cPanel** (tanpa Node.js, Redis, atau WebSocket di server).
UI diadaptasi dari template Next.js milik user: **Sandrone** (`D:\Project\Template\Sandrone\sandrone`).
Template ini nanti dipakai untuk membangun aplikasi kiosk koperasi.

- Prototipe/PRD kiosk (hanya referensi, **jangan dibangun di template**):
  https://claude.ai/artifact/6PeVBvQcdFguHw6Y9wKPmx. Acuan FE tetap Sandrone.
- PRD menyebut server lokal LAN: kalau diakses via `http://` tanpa SSL, set `FORCE_HTTPS=false`.

## Aturan kerja dari user (wajib)

- Bahasa: balas dan tulis UI dalam **Bahasa Indonesia**. Tidak ada i18n. `README.md` dalam **bahasa Inggris** (untuk GitHub); `NICOLE.md` dan `DEPLOYMENT_CPANEL.md` tetap Bahasa Indonesia.
- Kerja **bertahap**, berhenti untuk review di akhir tiap tahap (lihat Status).
- Pragmatis, hindari over-engineering. Tidak ada chart (Recharts/ChartCard sengaja dibuang).
- **Commit:** prefix `feat|fix|docs|del|chore|refactor|style|test|perf|build|ci`, pesan commit dalam
  **bahasa Inggris** (`fix(kiosk): hide exit button ...`). **Jangan pernah menambah `Co-Authored-By`** atau atribusi AI.
- **Nama contoh:** orang hanya *Hanashiro Yuriku*, *Yuriku*, atau *Riku*. Organisasi, perusahaan,
  atau toko: *Seleniasync*. Contoh seeder: admin `Hanashiro Yuriku` / `yuriku`, kasir `Riku` / `riku`.
- Login memakai **username** (bukan email). Role: `admin`, `kasir`, `kiosk` (akun perangkat kiosk).

## Status

| Tahap | Isi | Status |
| --- | --- | --- |
| 1 | Audit Sandrone, rencana, versi paket | Selesai |
| 2 | Core setup, adaptasi UI, 3 layout, hooks, pengaman 419/HTTPS/versi aset | **Selesai**, diverifikasi (tsc, build, 13 feature test, render di browser) |
| 3 | Auth username + `is_active`, RBAC, CRUD User (blueprint), Activity Log, ekspor Excel/PDF | **Selesai**, diverifikasi (tsc, build, 36 feature test, alur login → CRUD → ekspor di browser) |
| 4 | Verifikasi akhir + `DEPLOYMENT_CPANEL.md` + `composer release` | **Selesai**, diverifikasi (ZIP rilis diekstrak ke susunan `nicole/` + `public_html/`, production + `optimize`, login → daftar → ekspor di browser) |
| 5 | Contoh Produk + kiosk pemesanan + antrean Pesanan kasir + struk + KPI dasbor | **Selesai**, menunggu review (tsc, build, 62 feature test, alur kiosk → struk → kasir selesai, stok habis, upload gambar di browser). Lanjutan: ledger stok, batal otomatis, akun kiosk (wajib login), reset kiosk idle, kembalian tunai, bunyi pesanan baru, resize gambar, DRY enum/ekspor |

Akun seeder (`php artisan migrate --seed`): admin `yuriku`, kasir `riku`, kiosk `kiosk`, kata sandi `password`.
Di luar production seeder juga membuat 12 produk contoh (`ProductSeeder`, `firstOrCreate` per SKU).

## Langkah berikutnya

Review Tahap 5 oleh user. Setelah itu template selesai; proyek berikutnya (aplikasi kiosk
koperasi) dibuat dari template ini, dengan modul Produk/Pesanan sebagai titik awal yang boleh
diubah. Tambah modul dengan langkah di bawah. Deploy: `DEPLOYMENT_CPANEL.md`.
Versi PHP server klien masih ditanyakan (L13 butuh 8.3+).

## Cara menambah modul baru (contoh acuan: Users; Products untuk upload gambar)

1. Migrasi + model. Enum untuk kolom status/jenis. Perbarui ERD dan tabel di bagian **Database** README.
2. `app/Http/Requests/<Modul>/*Request.php` (validasi + normalisasi di `prepareForValidation`).
3. `app/Actions/<Modul>/*.php`: satu kelas per aksi, `DB::transaction()` +
   `ActivityLogService::log('<modul>.<aksi>', $model, $old, $new, 'Keterangan')`.
4. `app/Services/<Modul>QueryService.php`: `listQuery()` (`ListQuery::fromRequest` dengan
   whitelist sort/filter) dan `query()`; dipakai halaman **dan** ekspor.
5. Controller tipis: `index` mengirim `<items>` (paginate + `withQueryString` + `through`)
   dan `filters` (`$list->toArray($page)`).
6. Ekspor: kelas turunan `App\Exports\TableExport` (`title`, `headings`, `map`), route
   `<modul>.export/{format}` dengan `whereIn('format', TableExport::FORMATS)`.
7. Route di grup `auth` + `active` (+ `role:admin` bila perlu), lalu `composer types:routes`.
8. FE: salin `pages/users/index.tsx` (useTableQuery + useDataTable + toolbar + DownloadButton),
   tambah tipe di `types/index.d.ts`, menu di `config/navigation.ts` (`roles`), label aksi
   di `lib/activity.ts`.

## Lingkungan lokal (Windows + Laragon)

- PHP: `C:\laragon\bin\php\php-8.3.37-Win32-vs16-x64\php.exe` (ekstensi `zip` sudah diaktifkan).
- Composer: `php C:\laragon\bin\composer\composer.phar`. MySQL 8.4 root tanpa password, DB `nicole`.
- Jika `php`/`composer` tidak ada di PATH shell, pakai path lengkap di atas.
- `composer.json` mengunci `config.platform.php = 8.3.0` supaya lock tetap kompatibel dengan server PHP 8.3.
- Proyek di `D:\Project\Template\Nicole` (bukan `C:\laragon\www`): jalankan `composer dev`, buka `http://localhost:8000`.

## Perintah

```bash
composer dev            # artisan serve + vite (pakai @viteReactRefresh, sudah ada di blade)
npm run typecheck       # tsc --noEmit
npm run build           # public/build/ (yang diunggah ke cPanel)
php artisan test        # SQLite in-memory (phpunit.xml)
composer types:routes   # resources/js/types/ziggy.d.ts setelah route berubah
composer release        # release/nicole-*.zip: commit HEAD + vendor --no-dev + public/build (scripts/release.php)
```

Verifikasi sebelum menyatakan selesai: `npm run typecheck`, `npm run build`, `php artisan test`.

## Versi terkunci (dicek di npm/Packagist 2026-12-05)

Laravel ^13 (13.45, PHP ^8.3), tinker ^3, phpunit ^12.5, inertia-laravel ^3.8, ziggy ^2.7,
`@inertiajs/react` ^3.11, React 19.3, Vite 8 (rolldown), laravel-vite-plugin ^3.2, Tailwind 4.3,
TypeScript ~6.0. Naik dari Laravel 12 pada 2026-12-05 (klien memakai cPanel sendiri; PHP 8.3+ sedang
dikonfirmasi). Jika server ternyata hanya PHP 8.2: revert commit upgrade Laravel 13.
Ekspor: maatwebsite/excel ^3.1 (3.1.70, PhpSpreadsheet 1.30; 3.1 sudah mendukung Laravel 13, versi
4.x punya API berbeda) dan barryvdh/laravel-dompdf ^3.1 (3.1.2). Server butuh ekstensi `gd`, `zip`, `xml`.
Laravel 13: sesi diserialisasi JSON (`session.serialization`), cache tidak meng-unserialize objek
(`cache.serializable_classes=false`): jangan simpan objek PHP di sesi/cache, simpan array atau id.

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
resources/js/types/index.d.ts, global.d.ts     User, UserRow, ActivityLogRow, PageProps, PaginatedData<T>, FilterParams
app/Enums/UserRole.php                         admin|kasir|kiosk, label(), homeRoute() (kiosk→kiosk.index, lain→dashboard); FE: lib/roles.ts
app/Http/Middleware/EnsureUserHasRole.php      alias `role:admin,kasir`; akun kiosk yang GET halaman staf diarahkan balik ke /kiosk
app/Http/Middleware/EnsureUserIsActive.php     alias `active`: logout akun nonaktif di request berikutnya
app/Http/Requests/Auth/LoginRequest.php        username (lowercase), rate limit 5x/menit per username+IP, cek is_active
app/Http/Controllers/Auth/*                    LoginController (login/logout), ProfileController (nama + kata sandi)
app/Support/ListQuery.php                      q/filter/date/sort/per_page dari request (whitelist), toArray()=prop filters, describe()
app/Support/UserSessions.php                   revoke(): hapus sesi DB + rotasi remember_token
app/Services/ActivityLogService.php            log(action, subject, old, new, desc): simpan diff saja, tanpa atribut hidden
app/Services/UserQueryService.php              query list user (dipakai halaman + ekspor)
app/Actions/Users/*                            Create/Update/ResetUserPassword/ToggleUserActive (transaction + log)
app/Exports/TableExport.php                    dasar ekspor xlsx+pdf (view exports/table.blade.php), PDF maks 1000 baris
routes/web.php                                 publik: keep-alive; guest: login; auth+active: `/`→home per peran, logout, kiosk (+ POST orders throttle, struk signed); + role:admin,kasir: dasbor, profil, orders; + role:admin: products, users, activity-logs
lang/id/*.php                                  validation, auth, pagination (Bahasa Indonesia)
app/Enums/Concerns/HasLabels.php               values()/labels() untuk semua enum (cukup tulis label())
app/Enums/{ProductCategory,OrderStatus,PaymentMethod,StockMovementType}.php  FE: lib/orders.ts (label, opsi, computeTotals)
app/Models/{Product,Order,OrderItem,StockMovement}.php  uang = integer rupiah; order_items menyimpan salinan nama+harga
app/Models/Concerns/LocksRow.php               $model->lockRow(): SELECT ... FOR UPDATE + refresh atribut
app/Services/StockService.php                  SATU-SATUNYA jalur ubah stok: move() tulis stock_movements + saldo products.stock dalam transaksi pemanggil
app/Actions/Products/*                         Create (stok awal = mutasi 'awal'), Update (stok tidak bisa diedit, hanya nyala/mati hitung stok), AdjustStock (+/- dengan keterangan), ToggleProductActive
app/Support/ImageResizer.php                   gambar upload diperkecil maks 800 px + WebP (GD), EXIF dibuang
app/Actions/Orders/PlaceOrder.php              checkout kiosk: lockForUpdate produk, cek aktif+stok, harga dari DB, pajak, nomor Ymd-NNNN
app/Actions/Orders/{Complete,Cancel}Order.php  EnsureOrderOpen::lock (cegah dobel klik); selesai tunai = paid_amount/change_amount; batal = stok kembali; tanpa kasir = batal otomatis
app/Console/Commands/{ExpireOrders,CheckStock}.php  orders:expire (dijadwalkan tiap menit di routes/console.php), stock:check (saldo vs SUM ledger)
app/Services/{Product,Order}QueryService.php   list + ekspor; ProductQueryService::catalog() untuk kiosk; OrderQueryService::today() untuk dasbor
app/Http/Controllers/KioskController.php       index (products dipolling 15 dtk), store → Inertia::flash('order') → dialog, receipt (signed URL 30 menit)
app/Http/Controllers/{Product,Order}Controller.php  products: admin; orders: semua peran (antrean kasir, polling 5 dtk)
config/starter.php                             + store (nama/alamat/telp struk), order_tax_rate, order_expire_minutes (30)
resources/js/components/kiosk/*                cart-store (sessionStorage + useSyncExternalStore, sync dengan katalog), product-tile, cart-panel, order-placed-dialog; kiosk reset sendiri setelah 90 dtk idle (hooks/use-idle.ts)
resources/js/components/orders/*               order-detail-dialog, complete-order-dialog (uang diterima + kembalian); halaman Pesanan berbunyi (lib/sound.ts) saat latestOrderId naik
resources/js/components/products/*             product-form, adjust-stock-dialog; pages/products/edit.tsx menampilkan riwayat stok
resources/js/components/export-buttons.tsx     tombol Excel + PDF untuk toolbar list
resources/js/pages/kiosk/receipt.tsx           struk pesanan (dipakai kiosk dan halaman Pesanan); lebar kertas diingat per perangkat
tests/Feature/*Test.php                        CoreSafeguards (14), Auth (11), UserManagement (12), ProductManagement (11), KioskOrder (7), OrderManagement (8)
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
- Kiosk wajib login. Akun `kiosk` (satu per perangkat, login dengan "Ingat saya") hanya melihat
  kiosk dan tidak punya tombol keluar; admin mengeluarkannya lewat reset kata sandi/nonaktifkan.
  `orders.placed_by` mencatat perangkat asal pesanan. Kasir di kiosk mendapat tombol keluar,
  admin mendapat tombol kembali ke dasbor.
- User tidak pernah dihapus (riwayat log menunjuk ke mereka): cukup dinonaktifkan. Admin tidak
  bisa menurunkan peran atau menonaktifkan diri sendiri, jadi selalu ada minimal satu admin aktif.
- `last_login_at` dan `remember_token` di-update lewat `->toBase()->update()` supaya `updated_at`
  tidak berubah karena login.
- dompdf: aktifkan `isFontSubsettingEnabled` (tanpa itu PDF 3 baris = 880 KB karena font DejaVu utuh).
- Validasi aksi tanpa field (mis. "tidak dapat menonaktifkan akun sendiri") ditampilkan sebagai toast
  oleh halaman (lihat `onConfirm` di `pages/users/index.tsx`).
- Breadcrumb melewati segmen ID (`/users/5/edit` → "Pengguna / Ubah"); judul segmen di `SEGMENT_TITLES`.
- Tulis file PHP dengan tool Write/Edit, bukan heredoc + sed: backslash namespace mudah rusak.
- Deploy: `public/index.php` mencari aplikasi di `../` atau `../nicole` (`APP_FOLDER`) dan memanggil
  `usePublicPath(__DIR__)`; tanpa itu manifest Vite tidak ditemukan saat isi `public/` dipindah ke
  `public_html`. Jangan unggah `public/hot` (layar kosong). `config:cache` menyimpan path absolut:
  jalankan `optimize` di server, jangan unggah `bootstrap/cache/*.php` dari laptop.
- Seeder memakai `updateOrCreate` dengan kata sandi `password`: menjalankan `--seed` lagi di
  production mengembalikan kata sandi akun bawaan. Cron Job sekali jalan (deploy tanpa SSH)
  harus dihapus setelah selesai.
- File Manager cPanel menyembunyikan dotfile: centang *Show Hidden Files* agar `.htaccess` ikut
  tersalin ke `public_html` (tanpa itu semua halaman selain beranda 404).
- Setelah mengubah `.env` di server, jalankan `php artisan optimize` lagi (config di-cache).
- Data yang dikirim kiosk hanya `product_id` + `quantity`: harga, pajak, dan stok selalu dari DB
  di dalam `PlaceOrder`. Keranjang di FE cuma pratinjau.
- `Inertia::flash()` tidak ikut di HTML halaman pertama, hanya di respons XHR Inertia (alur
  redirect setelah POST). Di test, baca flash dengan request ber-header `X-Inertia` (lihat
  `KioskOrderTest::placedOrderFlash`).
- Upload file saat update: `form.post` + `_method: "put"` + `forceFormData` (PHP tidak membaca
  multipart pada PUT).
- Stok: jangan pernah `update(['stock' => ...])` atau `decrement` langsung; pakai
  `StockService::move()` setelah `lockRow()`. Form produk sengaja tidak mengirim angka stok
  (form yang dibuka sebelum ada penjualan akan menimpanya). Saldo di `products.stock` diperbarui
  di transaksi yang sama dengan ledger, bukan disinkronkan berkala. `stock:check` = jaring pengaman.
- Pesanan "baru" menahan stok sampai selesai/batal; `orders:expire` butuh cron `schedule:run`.
- Migrasi Tahap 5 diubah langsung (template belum pernah dirilis). Setelah ada server sungguhan,
  perubahan skema harus lewat migrasi baru.
