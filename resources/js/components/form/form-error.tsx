import { CircleExclamationPointIcon } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * A form-level message that belongs to no single field (e.g. "Username atau kata sandi
 * salah"). Pass the error the FormRequest attached to a non-field key:
 *
 *   <FormError message={form.errors.username} />
 */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <Alert variant="destructive" aria-live="polite">
      <CircleExclamationPointIcon />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
