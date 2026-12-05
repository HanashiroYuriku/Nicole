# Deploy ke cPanel

Panduan memasang Nicole di shared hosting cPanel. Server hanya butuh PHP dan MySQL: tanpa
Node.js, Redis, atau SSH. Semua yang perlu di-build dikerjakan di laptop.

Contoh di panduan ini memakai akun cPanel `USER`, domain `seleniasync.com`, dan folder
aplikasi `nicole`. Ganti sesuai milikmu.

## Ringkasan

1. Di laptop: `composer release` menghasilkan satu file ZIP.
2. Di cPanel: buat database, unggah lalu ekstrak ZIP, salin isi `nicole/public` ke `public_html`.
3. Buat `.env`, jalankan migrasi dan cache (lewat Terminal cPanel atau Cron Job sekali jalan).
4. Pasang cron scheduler per menit (bagian *Cron dan antrean*).
5. Masuk dan ganti kata sandi akun bawaan.

Susunan akhirnya:

```text
/home/USER/
├── nicole/          aplikasi (kode, vendor, storage, .env); TIDAK bisa diakses dari web
└── public_html/     isi folder public/ (index.php, .htaccess, build/)
```

## 1. Cek server

Di cPanel buka **Select PHP Version** (atau **MultiPHP Manager**):

- Versi PHP **8.3 atau lebih baru** (Laravel 13). Pilih 8.3 atau 8.4.
- Ekstensi aktif: `ctype`, `curl`, `dom`, `fileinfo`, `filter`, `gd`, `iconv`, `mbstring`,
  `openssl`, `pdo_mysql`, `session`, `simplexml`, `tokenizer`, `xml`, `xmlreader`,
  `xmlwriter`, `zip`. Hampir semuanya aktif secara default. `gd` dan `zip` dipakai ekspor
  Excel/PDF.
- Database: MySQL 5.7+ atau MariaDB 10.3+.

## 2. Buat paket rilis (di laptop)

Pastikan semua perubahan sudah di-commit (yang belum di-commit tidak ikut), lalu:

```bash
composer release
```

Hasilnya `release/nicole-<tanggal>-<commit>.zip`, berisi:

- kode dari commit terakhir;
- `vendor/` tanpa paket dev (sudah dikunci untuk PHP 8.3);
- `public/build/` hasil `npm run build`.

ZIP **tidak** berisi `.env`, test, sumber frontend, `node_modules`, atau `public/hot`.

> `public/hot` dibuat oleh `composer dev`. Kalau file itu ikut terunggah, halaman tampil kosong
> karena browser mencari Vite di laptopmu. `composer release` sudah membuangnya; hati-hati
> kalau mengunggah file secara manual.

## 3. Buat database

cPanel → **MySQL Database Wizard**:

1. Buat database, misalnya `USER_nicole` (cPanel menambah awalan `USER_`).
2. Buat user database dengan kata sandi kuat, misalnya `USER_nicole`.
3. Beri hak akses **ALL PRIVILEGES**.

Catat nama database, user, dan kata sandinya untuk `.env`.

## 4. Unggah dan ekstrak

cPanel → **File Manager**:

1. Buka folder home (`/home/USER`, satu tingkat **di atas** `public_html`).
2. **Upload** file ZIP, lalu klik kanan → **Extract**. Akan muncul folder `nicole/`.
3. Di pojok kanan atas klik **Settings** → centang **Show Hidden Files (dotfiles)**.
   Tanpa ini `.htaccess` tidak terlihat dan tidak ikut tersalin.
4. Buka `nicole/public`, pilih semua (termasuk `.htaccess`), lalu **Copy** ke `/home/USER/public_html`.

`public_html/index.php` otomatis menemukan aplikasi di folder `nicole` di sebelahnya. Kalau
folder aplikasinya diberi nama lain, ubah konstanta `APP_FOLDER` di `public_html/index.php`.

**Alternatif (lebih rapi, untuk subdomain atau addon domain):** di cPanel → **Domains**, atur
*Document Root* domain tersebut ke `nicole/public`. Langkah salin ke `public_html` tidak perlu.

## 5. Isi `.env`

Di File Manager, salin `nicole/.env.example` menjadi `nicole/.env`, lalu edit:

```dotenv
APP_NAME="Seleniasync"
APP_ENV=production
APP_KEY=                       # isi, lihat di bawah
APP_DEBUG=false
APP_URL=https://seleniasync.com

LOG_LEVEL=warning

DB_DATABASE=USER_nicole
DB_USERNAME=USER_nicole
DB_PASSWORD=kata-sandi-database

SESSION_SECURE_COOKIE=true     # situs memakai https
# FORCE_HTTPS default true saat APP_ENV=production

STORE_NAME="Seleniasync"       # dicetak di struk
STORE_ADDRESS="Jl. Contoh No. 1, Kota"
STORE_PHONE=0812-0000-0000
ORDER_TAX_RATE=0               # 0.11 untuk PPN 11%; 0 = tanpa baris pajak
ORDER_EXPIRE_MINUTES=30        # pesanan tak dibayar dibatalkan (butuh cron scheduler)
```

`APP_KEY` dibuat di laptop dengan perintah berikut, lalu salin hasilnya (`base64:...`):

```bash
php artisan key:generate --show
```

Jangan pernah membiarkan `APP_DEBUG=true` di production: halaman error akan menampilkan detail
teknis (stack trace, query, path server) ke pengunjung. Halaman **Dasbor** menampilkan pemeriksaan untuk hal ini.

## 6. Migrasi dan cache

Perintah yang dijalankan sekali setelah pemasangan pertama:

```bash
cd ~/nicole
php artisan migrate --force --seed
php artisan optimize
```

### Lewat Terminal cPanel (atau SSH)

Buka cPanel → **Terminal**, lalu jalankan perintah di atas. Cek dulu `php -v`. Kalau versinya
berbeda dengan versi PHP situs, pakai path lengkap, misalnya
`/opt/cpanel/ea-php83/root/usr/bin/php`.

### Tanpa Terminal: Cron Job sekali jalan

cPanel → **Cron Jobs** → tambah cron dengan jadwal *Once Per Minute* dan perintah:

```bash
cd /home/USER/nicole && /usr/local/bin/php artisan migrate --force --seed >> storage/logs/deploy.log 2>&1 && /usr/local/bin/php artisan optimize >> storage/logs/deploy.log 2>&1
```

Tunggu 1–2 menit. Pastikan `nicole/storage/logs/deploy.log` berisi `DONE`, lalu
**hapus cron itu**. Kalau dibiarkan, seeder akan terus mengembalikan kata sandi akun bawaan
menjadi `password`.

Di production seeder hanya membuat dua akun bawaan. Produk contoh hanya dibuat di lokal, jadi
katalog diisi lewat menu **Produk**.

## 7. Masuk dan amankan

1. Buka `https://seleniasync.com` dan masuk dengan `yuriku` / `password`.
2. Langsung ganti kata sandi di **Profil & kata sandi** (klik nama di kiri bawah).
3. Ganti kata sandi `riku` dan `kiosk` lewat menu **Pengguna**, atau nonaktifkan yang tidak dipakai.
4. Cek kartu **Pemeriksaan deploy** di Dasbor: semua harus hijau.

## 8. HTTPS

- Aktifkan sertifikat lewat cPanel → **SSL/TLS Status** (AutoSSL).
- Arahkan semua akses http ke https: cPanel → **Domains** → aktifkan **Force HTTPS Redirect**.
- Dengan `APP_ENV=production`, semua URL yang dibuat aplikasi otomatis memakai `https://`
  (`FORCE_HTTPS`), termasuk saat SSL diterminasi oleh proxy hosting.

## Memperbarui aplikasi

1. Di laptop: commit, lalu `composer release`.
2. Opsional: aktifkan mode perawatan dengan `php artisan down`.
3. Unggah dan ekstrak ZIP di `/home/USER` dengan menimpa file lama. `.env` dan isi `storage/`
   tidak tersentuh karena tidak ada di ZIP.
4. Salin ulang isi `nicole/public` ke `public_html`, terutama folder `build/`.
5. Jalankan:

   ```bash
   cd ~/nicole
   php artisan migrate --force
   php artisan optimize
   php artisan up
   ```

   Tanpa Terminal, pakai Cron Job sekali jalan seperti di langkah 6, **tanpa `--seed`**.

Pengguna yang sedang membuka aplikasi akan memuat ulang halaman secara otomatis pada klik
berikutnya, karena versi aset berubah. Tidak ada yang perlu dilakukan.

> **Setiap kali `.env` diubah**, jalankan `php artisan optimize` lagi. Konfigurasi di-cache, jadi
> perubahan `.env` diabaikan sampai cache dibuat ulang.

## Server lokal (LAN, tanpa SSL)

Untuk kiosk yang berjalan di jaringan lokal (misalnya Laragon di satu PC, diakses lewat
`http://192.168.1.10`):

```dotenv
APP_ENV=production
APP_DEBUG=false
APP_URL=http://192.168.1.10
FORCE_HTTPS=false
SESSION_SECURE_COOKIE=false
TRUSTED_PROXIES=
```

`FORCE_HTTPS=false` dan `SESSION_SECURE_COOKIE=false` wajib di http. Tanpa keduanya, link
mengarah ke `https://` yang tidak ada dan login selalu gagal dengan error 419. `TRUSTED_PROXIES`
dikosongkan karena tidak ada proxy di depan server. Pemeriksaan "Halaman dibuka lewat HTTPS" di
Dasbor akan merah; untuk server LAN itu wajar.

## File upload

Default `MEDIA_SERVE_MODE=route`: file upload disajikan lewat `/media/...` sehingga tidak perlu
`php artisan storage:link`, yang sering diblokir di shared hosting. Tidak ada yang perlu diatur.

## Cron dan antrean

**Wajib:** satu cron per menit untuk scheduler. cPanel → **Cron Jobs** → *Once Per Minute*:

```bash
cd /home/USER/nicole && /usr/local/bin/php artisan schedule:run >> /dev/null 2>&1
```

Cron ini tetap dipasang (berbeda dengan cron sekali jalan di langkah 6). Saat ini isinya
`orders:expire`: pesanan kiosk yang tidak dibayar dalam `ORDER_EXPIRE_MINUTES` menit (default 30)
dibatalkan dan stoknya kembali. Tanpa cron ini, pesanan yang ditinggal pelanggan menahan stok
sampai kasir membatalkannya sendiri.

Untuk antrean, jadwalkan `queue:work --stop-when-empty` di `routes/console.php`. Shared hosting
tidak mengizinkan proses yang berjalan terus.

## Kiosk dan stok

- **Pasang perangkat kiosk.** Kiosk hanya terbuka untuk akun yang login, jadi orang di internet
  tidak bisa membuat pesanan palsu. Buat satu akun peran **Kiosk** per perangkat di menu
  **Pengguna** (mis. `kiosk-1`, `kiosk-2`; seeder sudah membuat `kiosk`). Di perangkat itu buka
  situs, login dengan akun tersebut dan **centang "Ingat saya"**: layar kiosk tetap terbuka
  walau browser atau perangkat dinyalakan ulang. Akun kiosk tidak bisa membuka halaman lain dan
  tidak punya tombol keluar (supaya pelanggan tidak bisa menekannya).
- **Mengeluarkan perangkat kiosk** (pindah perangkat, perangkat hilang): di **Pengguna**, reset
  kata sandi atau nonaktifkan akun kiosk tersebut. Perangkat langsung keluar ke halaman login.
- **Cek konsistensi stok** (opsional, mis. lewat Terminal sebulan sekali):
  `php artisan stock:check`. Perintah ini mencocokkan stok tiap produk dengan riwayat mutasinya.
  Kalau ada yang tidak cocok (mis. stok pernah diubah langsung lewat phpMyAdmin), koreksi lewat
  **Sesuaikan stok**, jangan edit database langsung.
- Batas upload gambar produk 4 MB. Kalau `upload_max_filesize` PHP di server lebih kecil, naikkan
  di cPanel → **MultiPHP INI Editor**.

## Masalah umum

| Gejala | Penyebab dan solusi |
| --- | --- |
| Halaman kosong putih/hitam | `public_html/hot` ikut terunggah (hapus), atau `public_html/build/` tidak ada (salin dari `nicole/public/build`). |
| Error 500 | Lihat `nicole/storage/logs/laravel-*.log`. Penyebab tersering: `APP_KEY` kosong, kredensial database salah, atau folder `storage/` dan `bootstrap/cache/` tidak bisa ditulis (atur izin `755`). |
| Beranda terbuka, tapi `/login` dan halaman lain 404 | `.htaccess` tidak tersalin ke `public_html` (aktifkan *Show Hidden Files*). |
| Error `vendor/autoload.php` tidak ditemukan | Nama folder aplikasi bukan `nicole`: sesuaikan `APP_FOLDER` di `public_html/index.php`. |
| Login selalu error 419 / "Sesi berakhir" | `SESSION_SECURE_COOKIE=true` padahal situs dibuka lewat http, atau `SESSION_DOMAIN` salah (biarkan `null`). |
| Peringatan *mixed content*, aset gagal dimuat di https | `FORCE_HTTPS` mati di production; hapus barisnya atau set `true`, lalu `php artisan optimize`. |
| Perubahan `.env` tidak berpengaruh | Konfigurasi di-cache: jalankan `php artisan optimize`. |
| Error *Composer detected issues in your platform* | PHP di server di bawah 8.3. Naikkan di **Select PHP Version**. |
| Ekspor Excel/PDF gagal | Ekstensi `zip` atau `gd` belum aktif. |

## Cadangan

Gunakan cPanel → **Backup** untuk mengunduh database (atau **phpMyAdmin** → Export) dan folder
`nicole/storage/app` (file upload). Folder lain bisa dibuat ulang dari ZIP rilis.
