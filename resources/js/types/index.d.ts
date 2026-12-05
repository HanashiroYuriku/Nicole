/**
 * Shapes shared between the Laravel backend and the React pages. Keep them in step with
 * HandleInertiaRequests::share() and the controllers' Inertia::render() props.
 */

/** Mirrors App\Enums\UserRole. */
export type UserRole = "admin" | "kasir" | "kiosk";

export interface User {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  is_active: boolean;
}

/**
 * One-time messages shown as toasts. Set on the server with
 * `back()->with('success', '...')` or `Inertia::flash('success', '...')`.
 */
export interface FlashMessage {
  success?: string;
  error?: string;
  warning?: string;
  info?: string;
  /** The order just placed at the kiosk (KioskController::store). */
  order?: PlacedOrder;
}

/** Props every page receives (HandleInertiaRequests::share). */
export interface SharedProps {
  app: { name: string };
  auth: { user: User | null };
  /** Validation errors of the last request, keyed by field. */
  errors: Record<string, string>;
}

/** A page's own props plus the shared ones: `PageProps<{ users: PaginatedData<User> }>`. */
export type PageProps<T extends object = Record<string, never>> = T & SharedProps;

export interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

/** Laravel's LengthAwarePaginator as JSON (`->paginate()->withQueryString()`). */
export interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  /** 1-based index of the first row on this page; null when empty. */
  from: number | null;
  to: number | null;
  first_page_url: string;
  last_page_url: string;
  next_page_url: string | null;
  prev_page_url: string | null;
  path: string;
  links: PaginationLink[];
}

/**
 * List query params, as the server reads and echoes them back (`filters` prop). Every list
 * uses the same names, so `useTableQuery` and the backend's ListQuery stay generic:
 *
 *   ?q=budi&sort=-created_at&page=2&per_page=20&date_from=2026-01-01&date_to=2026-01-31&role=kasir
 *
 * `sort` is a field name, `-` prefix for descending. Module filters (role, status, ...) are
 * extra keys.
 */
export interface FilterParams {
  q?: string;
  sort?: string;
  page?: number;
  per_page?: number;
  /** Inclusive, `YYYY-MM-DD`. */
  date_from?: string;
  date_to?: string;
  [key: string]: string | number | undefined;
}

/** A row of the user list and the user edit form (UserQueryService::row). */
export interface UserRow {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  is_active: boolean;
  /** ISO 8601, null if the user never signed in. */
  last_login_at: string | null;
  created_at: string;
}

/** A row of the activity log (ActivityLogController). */
export interface ActivityLogRow {
  id: number;
  /** Machine name, e.g. "user.updated"; see lib/activity.ts for labels. */
  action: string;
  description: string;
  properties: { old?: Record<string, unknown>; new?: Record<string, unknown> } | null;
  ip_address: string | null;
  created_at: string;
  user: Pick<User, "id" | "name" | "username"> | null;
}

/** Mirrors App\Enums\ProductCategory. */
export type ProductCategory = "makanan" | "minuman" | "merchandise" | "jasa";

/** Mirrors App\Enums\OrderStatus. */
export type OrderStatus = "baru" | "selesai" | "batal";

/** Mirrors App\Enums\PaymentMethod. */
export type PaymentMethod = "tunai" | "qris" | "kartu";

/** A row of the product list and the edit form (ProductQueryService::row). Money in rupiah. */
export interface ProductRow {
  id: number;
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  /** null: stock is not tracked (services). */
  stock: number | null;
  is_active: boolean;
  image_url: string | null;
  updated_at: string;
}

/** A product on the kiosk (ProductQueryService::catalog): active ones only. */
export type KioskProduct = Pick<ProductRow, "id" | "name" | "category" | "price" | "stock" | "image_url">;

export interface OrderItemRow {
  id: number;
  /** Name and price as they were at checkout. */
  name: string;
  price: number;
  quantity: number;
  line_total: number;
}

/** An order with its lines (OrderQueryService::row). */
export interface OrderRow {
  id: number;
  /** e.g. "20261205-0007". */
  number: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  item_count: number;
  subtotal: number;
  tax: number;
  /** Fraction, 0.11 = 11%. */
  tax_rate: number;
  total: number;
  /** Cash handed over (= total for non-cash); null until completed. */
  paid_amount: number | null;
  change_amount: number | null;
  /** Name of the cashier who completed or cancelled it. */
  /** Kiosk account the order came from. */
  placer: string | null;
  handler: string | null;
  handled_at: string | null;
  created_at: string;
  items: OrderItemRow[];
}

/** Mirrors App\Enums\StockMovementType. */
export type StockMovementType = "awal" | "penjualan" | "batal" | "penyesuaian";

/** One line of a product's stock history (ProductQueryService::movements). */
export interface StockMovementRow {
  id: number;
  type: StockMovementType;
  /** Signed: + in, - out. */
  quantity: number;
  stock_after: number;
  note: string | null;
  order_number: string | null;
  /** Who did it; null for kiosk sales and automatic cancellations. */
  user: string | null;
  created_at: string;
}

/** Flashed once after a kiosk checkout. */
export interface PlacedOrder {
  number: string;
  total: number;
  item_count: number;
  payment_method: PaymentMethod;
  /** Signed, valid for 30 minutes. */
  receipt_url: string;
}
