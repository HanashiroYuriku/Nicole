import type { FormEvent } from "react";
import { useForm } from "@inertiajs/react";
import { route } from "ziggy-js";

import { FormPasswordInput } from "@/components/form/form-fields";
import { SubmitButton } from "@/components/form/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { UserRow } from "@/types";

interface ResetPasswordDialogProps {
  /** The user to reset; null closes the dialog. */
  user: UserRow | null;
  onClose: () => void;
}

/** The admin sets a new password and passes it to the user; they are signed out everywhere. */
export function ResetPasswordDialog({ user, onClose }: ResetPasswordDialogProps) {
  const form = useForm({ password: "", password_confirmation: "" });

  function close() {
    if (form.processing) return;
    form.reset();
    form.clearErrors();
    onClose();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    form.put(route("users.password", user.id), {
      preserveScroll: true,
      onSuccess: close,
      onError: () => form.reset(),
    });
  }

  return (
    <Dialog open={user !== null} onOpenChange={(open) => (open ? undefined : close())}>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Atur ulang kata sandi</DialogTitle>
            <DialogDescription>
              Kata sandi baru untuk <span className="font-medium">@{user?.username}</span>. Pengguna
              akan dikeluarkan dari semua perangkat.
            </DialogDescription>
          </DialogHeader>
          <FormPasswordInput
            label="Kata sandi baru"
            name="password"
            autoComplete="new-password"
            value={form.data.password}
            onChange={(value) => form.setData("password", value)}
            error={form.errors.password}
          />
          <FormPasswordInput
            label="Ulangi kata sandi baru"
            name="password_confirmation"
            autoComplete="new-password"
            value={form.data.password_confirmation}
            onChange={(value) => form.setData("password_confirmation", value)}
            error={form.errors.password_confirmation}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close} disabled={form.processing}>
              Batal
            </Button>
            <SubmitButton pending={form.processing}>Simpan kata sandi</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
