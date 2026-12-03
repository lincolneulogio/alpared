"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminSearch({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block">
      <span className="sr-only">{placeholder}</span>
      <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94] dark:text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] py-2.5 pr-3 pl-9 text-[13px] focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:placeholder:text-muted-foreground dark:focus:border-ring"
      />
    </label>
  );
}

/* ─── Switch ─────────────────────────────────────────────────── */
export function AdminSwitch({ checked, onChange, label, disabled = false }: { checked: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      disabled={disabled}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-default", checked ? "bg-primary" : "bg-[#c9cfcb] dark:bg-zinc-600")}
    >
      <span
        aria-hidden
        className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")}
      />
    </button>
  );
}

/* ─── Input ──────────────────────────────────────────────────── */
export const adminInput =
  "w-full rounded-lg border border-[#e5e8e3] bg-white px-3 py-2.5 text-[13px] font-normal focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:placeholder:text-muted-foreground dark:focus:border-ring dark:[color-scheme:dark]";

/* ─── Botones ────────────────────────────────────────────────── */
export function PrimaryButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cn("inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-50", props.className)}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cn("inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e5e8e3] px-4 py-2.5 text-[13px] font-bold text-[#475467] transition-colors hover:border-primary hover:text-primary disabled:opacity-50 dark:border-border dark:text-muted-foreground dark:hover:border-ring dark:hover:text-[#78c895]", props.className)}
    >
      {children}
    </button>
  );
}
