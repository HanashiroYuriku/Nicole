import type { FormEvent } from "react";
import { Head, useForm, usePage } from "@inertiajs/react";
import { route } from "ziggy-js";

import { FormInput, FormPasswordInput } from "@/components/form/form-fields";
import { SubmitButton } from "@/components/form/submit-button";
import { PageHeader } from "@/components/shared/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/roles";

function ProfileForm() {
  const user = usePage().props.auth.user;
  const form = useForm({ name: user?.name ?? "" });

  function submit(event: FormEvent) {
    event.preventDefault();
    form.patch(route("profile.update"), { preserveScroll: true });
  }

  return (
    <Card>
      <form onSubmit={submit}>
        <CardHeader>
          <CardTitle>Profil</CardTitle>
          <CardDescription>
            Username <span className="font-medium text-foreground">@{user?.username}</span> dan
            peran {user ? ROLE_LABELS[user.role] : "-"} hanya dapat diubah oleh admin.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 py-4">
          <FormInput
            label="Nama"
            name="name"
            value={form.data.name}
            onChange={(value) => form.setData("name", value)}
            error={form.errors.name}
            inputProps={{ autoComplete: "name" }}
          />
        </CardContent>
        <CardFooter>
          <SubmitButton pending={form.processing} disabled={!form.isDirty}>
            Simpan
          </SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}

function PasswordForm() {
  const form = useForm({ current_password: "", password: "", password_confirmation: "" });

  function submit(event: FormEvent) {
    event.preventDefault();
    form.put(route("profile.password"), {
      preserveScroll: true,
      onSuccess: () => form.reset(),
      onError: () => form.reset("password", "password_confirmation"),
    });
  }

  return (
    <Card>
      <form onSubmit={submit}>
        <CardHeader>
          <CardTitle>Kata sandi</CardTitle>
          <CardDescription>
            Minimal 8 karakter. Perangkat lain yang masuk dengan akun ini akan dikeluarkan.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 py-4">
          <FormPasswordInput
            label="Kata sandi saat ini"
            name="current_password"
            value={form.data.current_password}
            onChange={(value) => form.setData("current_password", value)}
            error={form.errors.current_password}
          />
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
        </CardContent>
        <CardFooter>
          <SubmitButton pending={form.processing}>Ubah kata sandi</SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}

export default function ProfileEdit() {
  return (
    <>
      <Head title="Profil & kata sandi" />
      <PageHeader title="Profil & kata sandi" description="Data akun yang sedang Anda gunakan." />
      <div className="grid max-w-2xl gap-6">
        <ProfileForm />
        <PasswordForm />
      </div>
    </>
  );
}
