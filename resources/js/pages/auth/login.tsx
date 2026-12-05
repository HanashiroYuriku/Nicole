import type { FormEvent } from "react";
import { Head, useForm } from "@inertiajs/react";
import { route } from "ziggy-js";

import { FormCheckbox, FormInput, FormPasswordInput } from "@/components/form/form-fields";
import { SubmitButton } from "@/components/form/submit-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Login() {
  const form = useForm({ username: "", password: "", remember: false });

  function submit(event: FormEvent) {
    event.preventDefault();
    form.post(route("login.store"), { onFinish: () => form.reset("password") });
  }

  return (
    <>
      <Head title="Masuk" />
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Masuk</CardTitle>
          <CardDescription>Gunakan username dan kata sandi akun Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            <FormInput
              label="Username"
              name="username"
              value={form.data.username}
              onChange={(value) => form.setData("username", value)}
              error={form.errors.username}
              inputProps={{
                autoComplete: "username",
                autoCapitalize: "none",
                autoCorrect: "off",
                spellCheck: false,
                autoFocus: true,
                required: true,
              }}
            />
            <FormPasswordInput
              label="Kata sandi"
              name="password"
              value={form.data.password}
              onChange={(value) => form.setData("password", value)}
              error={form.errors.password}
            />
            <FormCheckbox
              label="Ingat saya di perangkat ini"
              checked={form.data.remember}
              onChange={(checked) => form.setData("remember", checked)}
            />
            <SubmitButton pending={form.processing} pendingLabel="Memeriksa…" className="w-full">
              Masuk
            </SubmitButton>
            <p className="text-center text-xs text-muted-foreground">
              Lupa kata sandi? Minta admin untuk mengatur ulang.
            </p>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
