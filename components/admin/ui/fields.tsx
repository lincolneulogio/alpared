import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";
import { adminInput } from "./controls";

/**
 * Campos de formulario del panel: etiqueta en negrita, ayuda opcional y control.
 * `className` del control se fusiona con tailwind-merge, así cada uso puede
 * ajustar márgenes sin duplicar el componente.
 */
type FieldShellProps = {
  label: ReactNode;
  hint?: ReactNode;
  labelClassName?: string;
};

export function Hint({ children }: { children: ReactNode }): React.JSX.Element {
  return (
    <span className="mt-1 block text-[11.5px] font-normal leading-snug text-[#66736a] dark:text-muted-foreground">
      {children}
    </span>
  );
}

export function Field({ label, hint, labelClassName, children }: FieldShellProps & { children: ReactNode }): React.JSX.Element {
  return (
    <label className={cn("block text-[12.5px] font-bold", labelClassName)}>
      {label}
      {hint ? <Hint>{hint}</Hint> : null}
      {children}
    </label>
  );
}

export function TextField({
  label,
  hint,
  labelClassName,
  className,
  ...input
}: FieldShellProps & InputHTMLAttributes<HTMLInputElement>): React.JSX.Element {
  return (
    <Field label={label} hint={hint} labelClassName={labelClassName}>
      <input {...input} className={cn(adminInput, "mt-1.5", className)} />
    </Field>
  );
}

export function TextAreaField({
  label,
  hint,
  labelClassName,
  className,
  ...textarea
}: FieldShellProps & TextareaHTMLAttributes<HTMLTextAreaElement>): React.JSX.Element {
  return (
    <Field label={label} hint={hint} labelClassName={labelClassName}>
      <textarea {...textarea} className={cn(adminInput, "mt-1.5", className)} />
    </Field>
  );
}

export function SelectField({
  label,
  labelClassName,
  className,
  children,
  ...select
}: Omit<FieldShellProps, "hint"> & SelectHTMLAttributes<HTMLSelectElement>): React.JSX.Element {
  return (
    <Field label={label} labelClassName={labelClassName}>
      <select {...select} className={cn(adminInput, "mt-1.5", className)}>{children}</select>
    </Field>
  );
}

export function CheckboxField({
  label,
  ...input
}: { label: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className">): React.JSX.Element {
  return (
    <label className="flex items-center gap-2 text-[12.5px] font-bold">
      <input {...input} type="checkbox" className="h-4 w-4 accent-[#164b2d] dark:accent-[#78c895]" />
      {label}
    </label>
  );
}
