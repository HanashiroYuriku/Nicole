# Nicole

A **Laravel + Inertia.js (no SSR) + React + TypeScript + MySQL** starter template that deploys
to cPanel shared hosting: the production server needs only PHP and MySQL, with no Node.js,
Redis or WebSocket.

The UI is adapted from the Sandrone template (Next.js): design tokens, shadcn/ui components
(`radix-nova`), the data table and the layouts. It suits admin panels, POS/cashier apps and
touch-screen kiosks.

> **Status:** ready to use as a template (all five stages done). Deployment guide:
> [DEPLOYMENT_CPANEL.md](DEPLOYMENT_CPANEL.md). Project context: [NICOLE.md](NICOLE.md).
>
> **Language:** the app's UI, validation messages and the two documents above are in
> Indonesian; there is no i18n. Indonesian identifiers that appear below are translated where
> they first come up.

## Features

- **Username sign-in** with the roles `admin`, `kasir` (cashier) and `kiosk` (the `role:`
  middleware). An account can be deactivated, which signs it out of every device at once.
- **The Users module as the reference pattern:** FormRequest → Action (transaction + log) →
  QueryService, shared by the list page and the Excel/PDF export.
- **Activity log:** who did what, when, from which IP, and what data changed.
- **Kiosk ordering example:** a kiosk device signs in once with a `kiosk` account (which can
  open only the kiosk screen), customers order without signing in themselves, and a cashier
  takes payment and then completes the order or cancels it (the stock comes back). Prices, tax
  and stock are recalculated on the server inside a transaction. It comes with a Products module
  (images, stock, export) and receipts.
- **Stock with history:** every change (opening stock, sale, cancellation, adjustment) is
  recorded in `stock_movements`; unpaid orders are cancelled automatically and their stock
  returned.
- **Three layouts:** `AppLayout` (sidebar, header, Ctrl+K command palette, toasts),
  `AuthLayout`, and `KioskLayout` (fullscreen, large touch targets, session kept alive).
- **Server-side data table:** search, filters, date range, sorting and pagination are kept in
  the URL, so a view can be bookmarked.
- **Polling instead of WebSocket:** `usePolling` reloads selected props and pauses while the
  tab is hidden.
- **58/80 mm thermal receipts:** `ThermalReceiptLayout` prints only the receipt, with none of
  the dashboard around it.
- **Shared-hosting safeguards:** recovery from 419 errors (expired session), `https` forced
  behind a proxy, asset versioning from `manifest.json`, and uploads served without
  `symlink()`.
- **Reliable downloads:** `DownloadButton` for Excel/PDF, carrying the active filters.

## Stack

| Layer | Version |
| --- | --- |
| PHP | ^8.3 (Laravel 13) |
| Backend | Laravel ^13, `inertiajs/inertia-laravel` ^3.8, `tightenco/ziggy` ^2.7 |
| Frontend | React 19, TypeScript 6 (`strict`), Vite 8, Tailwind CSS 4, `@inertiajs/react` ^3.11 |
| Database | MySQL / MariaDB. Sessions, cache and queue use the `database` driver |

## Local setup

You need PHP 8.3+ (extensions `zip`, `gd`, `fileinfo`, `xml`, `mbstring`, `pdo_mysql`,
`bcmath`), Composer, MySQL and Node.js 20.19+. On Windows, Laragon provides all of them.

```bash
composer install
cp .env.example .env          # set DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan key:generate
php artisan migrate --seed
npm install
composer dev                  # php artisan serve + vite, open http://localhost:8000
```

Sample accounts from the seeder (password `password`; change them right away on a real server):

| Username | Name | Role |
| --- | --- | --- |
| `yuriku` | Hanashiro Yuriku | Admin |
| `riku` | Riku | Kasir (cashier) |
| `kiosk` | Kiosk Seleniasync | Kiosk (one account per kiosk device) |

Outside production the seeder also creates 12 sample products for the Seleniasync store. To try
the flow, sign in as `kiosk` and order a few products, then in another browser (or a private
window) sign in as `riku` and complete the order under the **Pesanan** (Orders) menu.

## Commands

| Command | What it does |
| --- | --- |
| `composer dev` | PHP server + Vite dev server |
| `npm run build` | Builds the assets into `public/build/` (the folder uploaded to cPanel) |
| `npm run typecheck` | `tsc --noEmit` |
| `php artisan test` | Feature tests (in-memory SQLite) |
| `composer types:routes` | Regenerates the Ziggy route types after adding routes |
| `composer release` | A ZIP ready to upload to cPanel (code + production `vendor/` + `public/build/`) |

## Deployment

The production server needs no Node.js, Composer or SSH. `composer release` on your machine
produces one ZIP: upload it to cPanel, extract it, fill in `.env` and run the migrations. The
full steps, including a local LAN server without SSL and a list of common problems, are in
[DEPLOYMENT_CPANEL.md](DEPLOYMENT_CPANEL.md) (in Indonesian).

## Frontend structure (`resources/js`)

```text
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
```

## Database

The schema is written as **Laravel migrations** in `database/migrations/` (code first). The
migrations are the single source of truth, so every table change goes through a new migration
file, never a direct edit in phpMyAdmin. Money is stored as **integer rupiah** (no decimals).
Status and type columns are strings whose values are guarded by PHP enums in `app/Enums/`.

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

`products.stock` is a balance updated **in the same transaction** as each new row in
`stock_movements`, through a single path: `StockService::move()`, with the product row locked
`FOR UPDATE`. There is no periodic sync, so the balance is never behind, and no page ever sums
the whole history (the `(product_id, id)` index serves the latest entries).
`php artisan stock:check` compares each balance with its history total as a safety net.

| Event | `type` | `quantity` |
| --- | --- | --- |
| Product created / stock tracking switched on | `awal` | + opening stock |
| Kiosk checkout | `penjualan` | − quantity ordered |
| Order cancelled by a cashier or expired | `batal` | + quantity returned |
| Goods received, damaged, stock-take difference | `penyesuaian` | + or −, note required |

## Rules worth knowing

- **File downloads** (Excel, PDF, print pages) always go through `<DownloadButton>` or
  `downloadFile()`, which render a plain `<a href>`. Never use Inertia's `<Link>` or
  `router.get()` for them.
- **Polling** replaces WebSocket: `usePolling({ only: ["prop"] })`. In the controller, send the
  polled prop as a closure (`'prop' => fn () => ...`).
- **Uploaded files** get their URL from `App\Support\MediaUrl::for($path)`, not
  `Storage::url()`, so they still work on hosts that block `symlink()` (`MEDIA_SERVE_MODE`).
- **Flash:** `return back()->with('success', '...')` shows as a toast.
- **Configuration** is read through `config()` (see `config/starter.php`), never `env()` outside
  the config folder, so it keeps working after `php artisan config:cache`.

## For AI agents

Project context, decisions, status and conventions are in [NICOLE.md](NICOLE.md) (in
Indonesian). `CLAUDE.md` and `AGENTS.md` only point to that file.

## License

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
