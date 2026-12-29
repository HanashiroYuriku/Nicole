# Nicole

A **Laravel + Inertia.js (no SSR) + React + TypeScript + MySQL** starter template that deploys to cPanel shared hosting: the production server needs only PHP and MySQL, with no Node.js, Redis or WebSocket. It suits admin panels, POS/cashier apps and touch-screen kiosks. The UI is adapted from the Sandrone template (Next.js): design tokens, shadcn/ui components (`radix-nova`), the data table and the layouts.

> **Status:** Ready to use as a template; there is no i18n, and the app's UI and validation messages are in Indonesian.

## Technical Specifications

* **Language:** PHP ^8.3 and TypeScript 6 (`strict`).
* **Backend:** Laravel ^13, `inertiajs/inertia-laravel` ^3.8, `tightenco/ziggy` ^2.7.
* **Frontend:** React 19, `@inertiajs/react` ^3.11, Vite 8, Tailwind CSS 4.
* **Database:** MySQL / MariaDB. Sessions, cache and queue use the `database` driver.
* **Exports:** `maatwebsite/excel` ^3.1 and `barryvdh/laravel-dompdf` ^3.1.
* **Hosting:** cPanel shared hosting with PHP and MySQL.
* **UI language:** Indonesian. [DEPLOYMENT_CPANEL.md](DEPLOYMENT_CPANEL.md) and [NICOLE.md](NICOLE.md) are also in Indonesian. Indonesian identifiers that appear below are translated where they first come up.

## Features

1. **Username sign-in:** Accounts have the roles `admin`, `kasir` (cashier) and `kiosk` (the `role:` middleware), and deactivating an account signs it out of every device at once.
2. **Users module as the reference pattern:** It follows FormRequest → Action (transaction + log) → QueryService, shared by the list page and the Excel/PDF export.
3. **Activity log:** It records who did what, when, from which IP, and what data changed.
4. **Kiosk ordering example:** A kiosk device signs in once with a `kiosk` account (which can open only the kiosk screen), customers order without signing in themselves, and a cashier takes payment and then completes the order or cancels it (the stock comes back).
5. **Server-side checkout:** Prices, tax and stock are recalculated on the server inside a transaction.
6. **Products module and receipts:** The kiosk example comes with products (images, stock, export) and receipts.
7. **Stock with history:** Every change (opening stock, sale, cancellation, adjustment) is recorded in `stock_movements`, and unpaid orders are cancelled automatically with their stock returned.
8. **Three layouts:** `AppLayout` (sidebar, header, Ctrl+K command palette, toasts), `AuthLayout`, and `KioskLayout` (fullscreen, large touch targets, session kept alive).
9. **Server-side data table:** Search, filters, date range, sorting and pagination are kept in the URL, so a view can be bookmarked.
10. **Polling instead of WebSocket:** `usePolling` reloads selected props and pauses while the tab is hidden.
11. **58/80 mm thermal receipts:** `ThermalReceiptLayout` prints only the receipt, with none of the dashboard around it.
12. **Shared-hosting safeguards:** It includes recovery from 419 errors (expired session), `https` forced behind a proxy, asset versioning from `manifest.json`, and uploads served without `symlink()`.
13. **Reliable downloads:** `DownloadButton` handles Excel/PDF downloads and carries the active filters.

## Architecture

The backend is a Laravel app split into controllers, actions, services and models, and it renders React pages through Inertia. Actions change data, and query services build the lists for pages and exports.

### Dependency Direction

An arrow means "references".

```mermaid
flowchart TD
    Routes --> Controllers
    Routes --> Exports
    Controllers --> Requests[Form Requests]
    Controllers --> Actions
    Controllers --> Services
    Controllers --> Exports
    Controllers --> Models
    Controllers --> Enums
    Controllers --> Support
    Commands[Console Commands] --> Actions
    Commands --> Services
    Commands --> Models
    Commands --> Enums
    Actions --> Services
    Actions --> Models
    Actions --> Enums
    Actions --> Support
```

### Request Flow

1. A route in `routes/web.php` applies the middleware, such as `auth`, `active` and `role:`.
2. For actions that take input, a FormRequest validates it.
3. The controller calls an Action, which changes data inside a transaction.
4. For list pages and exports, the controller asks a QueryService to build the list.
5. The controller returns an Inertia page, a redirect or a download.

## Project Structure

```text
app/
  Actions/                Data changes: orders, products, users
  Console/Commands/       stock:check, orders:expire
  Enums/                  Status, type and role values
  Exports/                Excel/PDF exports
  Http/                   Controllers, middleware, FormRequests
  Models/                 Eloquent models
  Services/               Activity log, stock and list queries
  Support/                List query, media URL, images, user sessions
config/                   Configuration (see starter.php)
database/                 Migrations, factories, seeders
lang/id/                  Indonesian messages
resources/js/
  app.tsx                 Entry: default layout per page folder, flash toasts, 419 handling
  pages/                  Inertia pages (auth/* → AuthLayout, kiosk/* → KioskLayout, others → AppLayout)
  layouts/                AppLayout, AuthLayout, KioskLayout
  components/ui/          shadcn/ui primitives (edited in place)
  components/data-table/  Server-side TanStack Table + useTableQuery (state in the URL)
  components/form/        Field wrappers for Inertia's useForm
  components/             DownloadButton, DateRangeFilter, ThermalReceiptLayout
  hooks/                  usePolling, useKeepAlive, useTheme, …
  lib/                    utils, session-guard (flash + 419), csrf, url, visit
  types/                  User, PageProps, PaginatedData<T>, FlashMessage, FilterParams
routes/                   web.php, media.php, console.php
scripts/                  release.php
tests/Feature/            Feature tests
```

## Getting Started

**Prerequisites:** PHP 8.3+ (extensions `zip`, `gd`, `fileinfo`, `xml`, `mbstring`, `pdo_mysql`, `bcmath`), Composer, MySQL and Node.js 20.19+. On Windows, Laragon provides all of them.

```bash
composer install
cp .env.example .env          # set DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan key:generate
php artisan migrate --seed
npm install
composer dev                  # php artisan serve + vite, open http://localhost:8000
```

The app runs at `http://localhost:8000`.

## Use as a Template

1. Make your own copy of this repository.
2. Follow [Getting Started](#getting-started).
3. Set `APP_NAME`, `DB_DATABASE` and the `STORE_*` values in `.env`.
4. Build new modules in the shape of the Users module.

## Configuration

| File | Purpose | What to do with it |
| --- | --- | --- |
| `.env.example` | Sample environment settings | Copy it to `.env` and fill in your values |
| `config/starter.php` | Starter template settings | Read them through `config()` |

| Setting | Default in `.env.example` | Purpose |
| --- | --- | --- |
| `APP_NAME` | `Nicole` | Application name |
| `APP_ENV` | `local` | Environment |
| `APP_KEY` | empty | Application key, set by `php artisan key:generate` |
| `APP_DEBUG` | `true` | Debug mode |
| `APP_URL` | `http://localhost:8000` | Application address |
| `APP_TIMEZONE` | `Asia/Jakarta` | Time zone |
| `APP_LOCALE` | `id` | Locale |
| `APP_FALLBACK_LOCALE` | `en` | Fallback locale |
| `APP_FAKER_LOCALE` | `id_ID` | Locale for fake data |
| `APP_MAINTENANCE_DRIVER` | `file` | Maintenance mode driver |
| `BCRYPT_ROUNDS` | `12` | Password hashing cost |
| `LOG_CHANNEL` | `daily` | Log channel |
| `LOG_STACK` | `single` | Channels of the log stack |
| `LOG_DEPRECATIONS_CHANNEL` | `null` | Channel for deprecation warnings |
| `LOG_LEVEL` | `debug` | Lowest level that is logged |
| `LOG_DAILY_DAYS` | `14` | Days that daily logs are kept |
| `DB_CONNECTION` | `mysql` | Database driver (use utf8mb4) |
| `DB_HOST` | `127.0.0.1` | Database host |
| `DB_PORT` | `3306` | Database port |
| `DB_DATABASE` | `nicole` | Database name |
| `DB_USERNAME` | `root` | Database user |
| `DB_PASSWORD` | empty | Database password |
| `SESSION_DRIVER` | `database` | Session storage |
| `SESSION_LIFETIME` | `120` | Session lifetime in minutes |
| `SESSION_ENCRYPT` | `false` | Session encryption |
| `SESSION_PATH` | `/` | Session cookie path |
| `SESSION_DOMAIN` | `null` | Session cookie domain |
| `SESSION_SECURE_COOKIE` | `false` | Set to `true` in production behind https |
| `CACHE_STORE` | `database` | Cache storage |
| `QUEUE_CONNECTION` | `database` | Queue driver |
| `BROADCAST_CONNECTION` | `log` | Broadcast driver |
| `FILESYSTEM_DISK` | `local` | Default filesystem disk |
| `FORCE_HTTPS` | commented out (`true` when `APP_ENV=production`) | Forces `https://` in every generated URL |
| `TRUSTED_PROXIES` | `*` | Proxies whose `X-Forwarded-*` headers are trusted: `*` or a comma-separated IP list |
| `MEDIA_SERVE_MODE` | `route` | `route` serves uploads through `/media`; `url` uses the disk URL |
| `PUBLIC_DISK_ROOT` | commented out | Upload folder, only with `MEDIA_SERVE_MODE=url` when `symlink()` is blocked |
| `PUBLIC_DISK_URL` | commented out | Upload URL, used with `PUBLIC_DISK_ROOT` |
| `STORE_NAME` | `Seleniasync` | Store name printed on receipts |
| `STORE_ADDRESS` | empty | Store address printed on receipts |
| `STORE_PHONE` | empty | Store phone printed on receipts |
| `ORDER_TAX_RATE` | `0` | Tax on orders as a fraction (`0.11` = PPN 11%); `0` hides the tax line |
| `ORDER_EXPIRE_MINUTES` | `30` | Unpaid kiosk orders are cancelled after this many minutes (needs the scheduler cron); `0` = never |
| `MAIL_MAILER` | `log` | Mail driver |
| `MAIL_SCHEME` | `null` | Mail scheme |
| `MAIL_HOST` | `127.0.0.1` | Mail server host |
| `MAIL_PORT` | `2525` | Mail server port |
| `MAIL_USERNAME` | `null` | Mail user |
| `MAIL_PASSWORD` | `null` | Mail password |
| `MAIL_FROM_ADDRESS` | `hello@example.com` | Sender address |
| `MAIL_FROM_NAME` | `${APP_NAME}` | Sender name |
| `VITE_APP_NAME` | `${APP_NAME}` | Application name for the frontend |

## Usage

Sample accounts from the seeder (password `password`; change them right away on a real server):

| Username | Name | Role |
| --- | --- | --- |
| `yuriku` | Hanashiro Yuriku | Admin |
| `riku` | Riku | Kasir (cashier) |
| `kiosk` | Kiosk Seleniasync | Kiosk (one account per kiosk device) |

Outside production the seeder also creates 12 sample products for the Seleniasync store. To try the flow, sign in as `kiosk` and order a few products, then in another browser (or a private window) sign in as `riku` and complete the order under the **Pesanan** (Orders) menu.

## Database

The schema is written as **Laravel migrations** in `database/migrations/` (code first). The migrations are the single source of truth, so every table change goes through a new migration file, never a direct edit in phpMyAdmin. Money is stored as **integer rupiah** (no decimals). Status and type columns are strings whose values are guarded by PHP enums in `app/Enums/`.

The stored values are Indonesian:

| Column | Values |
| --- | --- |
| `users.role` | `admin`, `kasir` (cashier), `kiosk` |
| `products.category` | `makanan` (food), `minuman` (drinks), `merchandise`, `jasa` (services) |
| `orders.status` | `baru` (new), `selesai` (completed), `batal` (cancelled) |
| `orders.payment_method` | `tunai` (cash), `qris` (QR payment), `kartu` (card) |
| `stock_movements.type` | `awal` (opening stock), `penjualan` (sale), `batal` (cancellation), `penyesuaian` (adjustment) |

### ERD

```mermaid
erDiagram
    users ||--o{ orders : "places (placed_by, kiosk account)"
    users ||--o{ orders : "handles (handled_by, cashier)"
    users ||--o{ stock_movements : "records"
    users ||--o{ activity_logs : "performs"
    users ||--o{ sessions : "signs in"
    products ||--o{ order_items : "ordered as"
    products ||--o{ stock_movements : "stock history"
    orders ||--|{ order_items : "contains"
    orders ||--o{ stock_movements : "sale / cancellation"

    users {
        bigint id PK
        string name
        string username UK "lowercase"
        string password
        string role "admin | kasir | kiosk"
        boolean is_active
        timestamp last_login_at
        string remember_token
        timestamps created_updated
    }
    products {
        bigint id PK
        string sku UK "e.g. MKN-001"
        string name
        string category "makanan | minuman | merchandise | jasa"
        int price "rupiah"
        int stock "NULL = stock not tracked"
        boolean is_active "shown on the kiosk"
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
        int paid_amount "cash received"
        int change_amount "change given"
        decimal tax_rate "copied when ordered"
        bigint placed_by FK "kiosk account that placed it"
        bigint handled_by FK "cashier, NULL = auto-cancelled"
        timestamp handled_at
        timestamps created_updated
    }
    order_items {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        string name "copied when ordered"
        int price "copied when ordered"
        int quantity
        int line_total
    }
    stock_movements {
        bigint id PK
        bigint product_id FK
        string type "awal | penjualan | batal | penyesuaian"
        int quantity "+ in, - out"
        int stock_after "balance after the change"
        bigint order_id FK "nullable"
        bigint user_id FK "nullable, NULL = system (auto-cancel)"
        string note
        timestamp created_at
    }
    activity_logs {
        bigint id PK
        bigint user_id FK "nullable"
        string action "e.g. product.created"
        string subject_type "model that changed"
        bigint subject_id
        string description
        json properties "old/new (changed fields only)"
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

### Tables

| Table | Holds | Key notes |
| --- | --- | --- |
| `users` | Staff accounts (admin, cashier) and kiosk devices | Never deleted, only `is_active = false` (history points to them) |
| `products` | The kiosk catalog | `stock` = current balance; `NULL` for services or products whose stock is not tracked |
| `orders` | Orders from the kiosk | A `baru` (new) order holds its stock until it is completed or cancelled; no cashier = cancelled automatically |
| `order_items` | Order lines | Keep a **copy** of the name and price, so old orders don't change when a product is edited |
| `stock_movements` | Stock history (ledger) | Append only, never updated. `SUM(quantity)` per product = `products.stock` |
| `activity_logs` | Activity log | Who, when, from which IP, and what data changed |
| `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs` | Laravel's own tables | The `database` driver (no Redis on cPanel) |

### Stock rules

`products.stock` is a balance updated **in the same transaction** as each new row in `stock_movements`, through a single path: `StockService::move()`, with the product row locked `FOR UPDATE`. There is no periodic sync, so the balance is never behind, and no page ever sums the whole history (the `(product_id, id)` index serves the latest entries). `php artisan stock:check` compares each balance with its history total as a safety net.

| Event | `type` | `quantity` |
| --- | --- | --- |
| Product created / stock tracking switched on | `awal` | + opening stock |
| Kiosk checkout | `penjualan` | − quantity ordered |
| Order cancelled by a cashier or expired | `batal` | + quantity returned |
| Goods received, damaged, stock-take difference | `penyesuaian` | + or −, note required |

## Rules worth knowing

- **File downloads** (Excel, PDF, print pages) always go through `<DownloadButton>` or `downloadFile()`, which render a plain `<a href>`. Never use Inertia's `<Link>` or `router.get()` for them.
- **Polling** replaces WebSocket: `usePolling({ only: ["prop"] })`. In the controller, send the polled prop as a closure (`'prop' => fn () => ...`).
- **Uploaded files** get their URL from `App\Support\MediaUrl::for($path)`, not `Storage::url()`, so they still work on hosts that block `symlink()` (`MEDIA_SERVE_MODE`).
- **Flash:** `return back()->with('success', '...')` shows as a toast.
- **Configuration** is read through `config()` (see `config/starter.php`), never `env()` outside the config folder, so it keeps working after `php artisan config:cache`.

## Deployment

The production server needs no Node.js, Composer or SSH. `composer release` on your machine produces one ZIP: upload it to cPanel, extract it, fill in `.env` and run the migrations. For scheduled tasks, one cPanel cron runs `php artisan schedule:run` every minute. The full steps, including a local LAN server without SSL and a list of common problems, are in [DEPLOYMENT_CPANEL.md](DEPLOYMENT_CPANEL.md) (in Indonesian).

## For AI agents

Project context, decisions, status and conventions are in [NICOLE.md](NICOLE.md) (in Indonesian). `CLAUDE.md` and `AGENTS.md` only point to that file.

## Development

| Command | What it does |
| --- | --- |
| `composer setup` | Installs dependencies, creates `.env` if missing, generates the key, migrates and builds the assets |
| `composer dev` | PHP server + Vite dev server |
| `npm run dev` | Vite dev server only |
| `npm run build` | Builds the assets into `public/build/` (the folder uploaded to cPanel) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check` | Type check, then build |
| `php artisan test` | Feature tests (in-memory SQLite) |
| `composer test` | Clears the config cache, then runs the tests |
| `php artisan stock:check` | Compares stock balances with the stock history |
| `composer types:routes` | Regenerates the Ziggy route types after adding routes |
| `composer release` | A ZIP ready to upload to cPanel (code + production `vendor/` + `public/build/`) |

### Pre-Push Checklist

Before committing and pushing, run the verification suite locally:

```bash
# 1. Type check and build the frontend
npm run check

# 2. Run the tests
composer test
```

## Known Limitations

* There is no i18n. The UI and validation messages are in Indonesian.
* Unpaid orders are cancelled automatically only when the scheduler runs (`php artisan schedule:run`).

## License

[MIT](LICENSE)

## Credits & Acknowledgements

* **Hanashiro Yuriku | Dionisius Geovanni Caesario**
* **Claude Code** - _AI Pair Programmer_
  Adapted the Sandrone UI to Laravel + Inertia and implemented the template's core: layouts,
  server-side data table, polling, thermal receipt printing and the shared-hosting safeguards,
  verifying every stage with type checks, builds, feature tests and in-browser rendering.
* **Yuriku & Agents** - *Personal AI team, powered by Claude*
  Tokiha (Application Maintainer): prepared this README.

**Disclaimer:** *The name Nicole used in this template is inspired by a character from Genshin Impact. This project is open-source, purely for personal/educational purposes, and is not affiliated with, endorsed, or sponsored by HoYoverse/Cognosphere.*
