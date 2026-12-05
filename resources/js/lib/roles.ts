import type { UserRole } from "@/types";

/** Display names of App\Enums\UserRole. Add a role here and in the enum together. */
export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  kasir: "Kasir",
  kiosk: "Kiosk",
};

export const ROLE_OPTIONS = (Object.keys(ROLE_LABELS) as UserRole[]).map((value) => ({
  value,
  label: ROLE_LABELS[value],
}));
