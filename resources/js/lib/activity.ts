/**
 * Labels for ActivityLogService action names. A new action without a label here is
 * shown by its machine name, so adding one is optional but nicer.
 */
export const ACTIVITY_LABELS: Record<string, string> = {
  "auth.login": "Masuk",
  "auth.logout": "Keluar",
  "profile.updated": "Ubah profil",
  "profile.password_changed": "Ubah kata sandi",
  "user.created": "Tambah pengguna",
  "user.updated": "Ubah pengguna",
  "user.password_reset": "Atur ulang kata sandi",
  "user.activated": "Aktifkan pengguna",
  "user.deactivated": "Nonaktifkan pengguna",
  "user.exported": "Ekspor pengguna",
  "product.created": "Tambah produk",
  "product.updated": "Ubah produk",
  "product.activated": "Aktifkan produk",
  "product.deactivated": "Nonaktifkan produk",
  "product.exported": "Ekspor produk",
  "product.stock_adjusted": "Sesuaikan stok",
  "order.completed": "Selesaikan pesanan",
  "order.cancelled": "Batalkan pesanan",
  "order.expired": "Pesanan batal otomatis",
  "order.exported": "Ekspor pesanan",
};

export function activityLabel(action: string): string {
  return ACTIVITY_LABELS[action] ?? action;
}
