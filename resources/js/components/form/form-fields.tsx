import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

/**
 * Field wrappers for Inertia's useForm: label, control, description and the server's
 * validation message (FormRequest) in one line each.
 *
 *   const form = useForm({ name: "" });
 *   <FormInput
 *     label="Nama"
 *     value={form.data.name}
 *     onChange={(value) => form.setData("name", value)}
 *     error={form.errors.name}
 *   />
 *
 * For a control not covered here, use `FormField` with a render function.
 */

interface BaseFieldProps {
  label: ReactNode;
  /** Validation message, usually `form.errors.field`. */
  error?: string;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
  /** Use the HTML name of the field, for password managers and autofill. */
  name?: string;
}

interface ControlProps {
  "aria-invalid": boolean;
  "aria-describedby"?: string;
  disabled?: boolean;
}

interface FormFieldProps extends Omit<BaseFieldProps, "name"> {
  orientation?: "vertical" | "horizontal";
  /** Shown at the end of the label row, e.g. a "Lupa kata sandi?" link. Vertical only. */
  labelAction?: ReactNode;
  children: (props: { id: string; controlProps: ControlProps }) => ReactNode;
}

/** The generic wrapper the others build on. */
export function FormField({
  label,
  error,
  description,
  disabled,
  className,
  orientation = "vertical",
  labelAction,
  children,
}: FormFieldProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const invalid = Boolean(error);
  const describedBy =
    [description ? descriptionId : null, invalid ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  const control = children({
    id,
    controlProps: { "aria-invalid": invalid, "aria-describedby": describedBy, disabled },
  });
  const messages = (
    <>
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
      {invalid ? <FieldError id={errorId} errors={[{ message: error }]} /> : null}
    </>
  );

  if (orientation === "horizontal") {
    return (
      <Field orientation="horizontal" data-invalid={invalid} className={className}>
        {control}
        <FieldContent>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          {messages}
        </FieldContent>
      </Field>
    );
  }

  return (
    <Field data-invalid={invalid} className={className}>
      {labelAction ? (
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          {labelAction}
        </div>
      ) : (
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
      )}
      {control}
      {messages}
    </Field>
  );
}

type InputProps = Omit<
  ComponentProps<typeof Input>,
  "id" | "name" | "value" | "defaultValue" | "onChange" | "disabled" | "className"
>;

/** Text-like inputs (text, email, search, tel, url, date, number as text). */
export function FormInput({
  value,
  onChange,
  inputProps,
  labelAction,
  ...props
}: BaseFieldProps & {
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  inputProps?: InputProps;
  labelAction?: ReactNode;
}) {
  return (
    <FormField {...props} labelAction={labelAction}>
      {({ id, controlProps }) => (
        <Input
          {...inputProps}
          {...controlProps}
          id={id}
          name={props.name}
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FormField>
  );
}

/** Password with a show/hide button. */
export function FormPasswordInput({
  value,
  onChange,
  autoComplete = "current-password",
  labelAction,
  ...props
}: BaseFieldProps & {
  value: string;
  onChange: (value: string) => void;
  autoComplete?: "current-password" | "new-password";
  labelAction?: ReactNode;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField {...props} labelAction={labelAction}>
      {({ id, controlProps }) => (
        <InputGroup>
          <InputGroupInput
            {...controlProps}
            id={id}
            name={props.name}
            type={visible ? "text" : "password"}
            autoComplete={autoComplete}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={visible}
              onClick={() => setVisible((current) => !current)}
            >
              {visible ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      )}
    </FormField>
  );
}

type TextareaProps = Omit<
  ComponentProps<typeof Textarea>,
  "id" | "name" | "value" | "defaultValue" | "onChange" | "disabled" | "className"
>;

export function FormTextarea({
  value,
  onChange,
  textareaProps,
  ...props
}: BaseFieldProps & {
  value: string | null | undefined;
  onChange: (value: string) => void;
  textareaProps?: TextareaProps;
}) {
  return (
    <FormField {...props}>
      {({ id, controlProps }) => (
        <Textarea
          {...textareaProps}
          {...controlProps}
          id={id}
          name={props.name}
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FormField>
  );
}

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export function FormSelect({
  value,
  onChange,
  options,
  placeholder = "Pilih…",
  ...props
}: BaseFieldProps & {
  value: string | null | undefined;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
}) {
  return (
    <FormField {...props}>
      {({ id, controlProps }) => (
        <Select
          name={props.name}
          value={value ?? ""}
          onValueChange={onChange}
          disabled={controlProps.disabled}
        >
          <SelectTrigger {...controlProps} id={id} className="w-full">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}

/** On/off setting that applies as a whole (e.g. "Akun aktif"). */
export function FormSwitch({
  checked,
  onChange,
  ...props
}: BaseFieldProps & { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <FormField {...props} orientation="horizontal">
      {({ id, controlProps }) => (
        <Switch
          {...controlProps}
          id={id}
          name={props.name}
          checked={checked}
          onCheckedChange={onChange}
        />
      )}
    </FormField>
  );
}

/** Agreement or opt-in checkbox (e.g. "Ingat saya"). */
export function FormCheckbox({
  checked,
  onChange,
  ...props
}: BaseFieldProps & { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <FormField {...props} orientation="horizontal">
      {({ id, controlProps }) => (
        <Checkbox
          {...controlProps}
          id={id}
          name={props.name}
          checked={checked}
          onCheckedChange={(state) => onChange(state === true)}
        />
      )}
    </FormField>
  );
}
