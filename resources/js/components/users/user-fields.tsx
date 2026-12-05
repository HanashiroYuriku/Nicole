import { FormInput, FormSelect } from "@/components/form/form-fields";
import { ROLE_OPTIONS } from "@/lib/roles";

type Field = "name" | "username" | "role";

interface UserFieldsProps {
  data: Record<Field, string>;
  errors: Partial<Record<Field, string>>;
  setField: (field: Field, value: string) => void;
  /** The signed-in admin editing their own account can't change their role. */
  roleLocked?: boolean;
}

/** Name, username and role: the fields the create and edit pages share. */
export function UserFields({ data, errors, setField, roleLocked = false }: UserFieldsProps) {
  return (
    <>
      <FormInput
        label="Nama"
        name="name"
        value={data.name}
        onChange={(value) => setField("name", value)}
        error={errors.name}
        inputProps={{ autoComplete: "off", autoFocus: true }}
      />
      <FormInput
        label="Username"
        name="username"
        value={data.username}
        onChange={(value) => setField("username", value.toLowerCase())}
        error={errors.username}
        description="Dipakai untuk masuk. Huruf kecil, angka, titik, garis bawah, atau tanda hubung."
        inputProps={{ autoComplete: "off", autoCapitalize: "none", spellCheck: false }}
      />
      <FormSelect
        label="Peran"
        name="role"
        value={data.role}
        onChange={(value) => setField("role", value)}
        options={ROLE_OPTIONS}
        error={errors.role}
        disabled={roleLocked}
        description={roleLocked ? "Peran akun Anda sendiri tidak dapat diubah." : undefined}
      />
    </>
  );
}
