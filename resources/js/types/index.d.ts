/**
 * Shapes shared between the Laravel backend and the React pages. Keep them in step with
 * HandleInertiaRequests::share() and the controllers' Inertia::render() props.
 */

/** Mirrors App\Enums\UserRole. */
export type UserRole = "admin" | "kasir";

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
