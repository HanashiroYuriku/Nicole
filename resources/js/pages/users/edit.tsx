import type { FormEvent } from "react";
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import { route } from "ziggy-js";

import { SubmitButton } from "@/components/form/submit-button";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { UserFields } from "@/components/users/user-fields";
import { formatDateTime } from "@/lib/utils";
import type { PageProps, UserRow } from "@/types";

export default function UserEdit({ user }: PageProps<{ user: UserRow }>) {
  const currentUser = usePage().props.auth.user;
  const isSelf = currentUser?.id === user.id;
  const form = useForm({ name: user.name, username: user.username, role: user.role as string });

  function submit(event: FormEvent) {
    event.preventDefault();
    form.put(route("users.update", user.id));
  }

  return (
    <>
      <Head title={`Ubah ${user.name}`} />
      <PageHeader
        title="Ubah pengguna"
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={user.is_active ? "secondary" : "destructive"}>
              {user.is_active ? "Aktif" : "Nonaktif"}
            </Badge>
            Login terakhir: {user.last_login_at ? formatDateTime(user.last_login_at) : "belum pernah"}
          </span>
        }
      />
      <Card className="max-w-2xl">
        <form onSubmit={submit}>
          <CardContent className="flex flex-col gap-4 py-2">
            <UserFields
              data={form.data}
              errors={form.errors}
              setField={(field, value) => form.setData(field, value)}
              roleLocked={isSelf}
            />
            <p className="text-sm text-muted-foreground">
              Kata sandi dan status aktif diubah dari menu aksi di daftar pengguna.
            </p>
          </CardContent>
          <CardFooter className="mt-4 gap-2">
            <SubmitButton pending={form.processing} disabled={!form.isDirty}>
              Simpan perubahan
            </SubmitButton>
            <Button variant="outline" asChild>
              <Link href={route("users.index")}>Batal</Link>
            </Button>
          </CardFooter>
        </form>
      </Card>
    </>
  );
}
