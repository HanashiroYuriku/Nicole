import type { FormEvent } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import { route } from "ziggy-js";

import { FormPasswordInput } from "@/components/form/form-fields";
import { SubmitButton } from "@/components/form/submit-button";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { UserFields } from "@/components/users/user-fields";

export default function UserCreate() {
  const form = useForm({
    name: "",
    username: "",
    role: "kasir",
    password: "",
    password_confirmation: "",
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    form.post(route("users.store"), {
      onError: () => form.reset("password", "password_confirmation"),
    });
  }

  return (
    <>
      <Head title="Tambah pengguna" />
      <PageHeader title="Tambah pengguna" description="Akun baru langsung aktif dan bisa dipakai masuk." />
      <Card className="max-w-2xl">
        <form onSubmit={submit}>
          <CardContent className="flex flex-col gap-4 py-2">
            <UserFields
              data={form.data}
              errors={form.errors}
              setField={(field, value) => form.setData(field, value)}
            />
            <FormPasswordInput
              label="Kata sandi"
              name="password"
              autoComplete="new-password"
              value={form.data.password}
              onChange={(value) => form.setData("password", value)}
              error={form.errors.password}
              description="Minimal 8 karakter. Berikan ke pengguna; ia bisa menggantinya di menu profil."
            />
            <FormPasswordInput
              label="Ulangi kata sandi"
              name="password_confirmation"
              autoComplete="new-password"
              value={form.data.password_confirmation}
              onChange={(value) => form.setData("password_confirmation", value)}
              error={form.errors.password_confirmation}
            />
          </CardContent>
          <CardFooter className="mt-4 gap-2">
            <SubmitButton pending={form.processing}>Simpan</SubmitButton>
            <Button variant="outline" asChild>
              <Link href={route("users.index")}>Batal</Link>
            </Button>
          </CardFooter>
        </form>
      </Card>
    </>
  );
}
