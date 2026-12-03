"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ─── Tarjeta ────────────────────────────────────────────────── */
export function AdminCard({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] dark:border dark:border-border", className)} aria-label={title}>
      {title ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-[16px] font-bold text-[#17251c] dark:text-white">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/* ─── Stat ───────────────────────────────────────────────────── */
export function AdminStat({ icon, label, value, hint }: { icon: ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] dark:border dark:border-border">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eef3ec] text-primary dark:bg-[#267747]/20 dark:text-[#83c999]">
        {icon}
      </span>
      <p className="mt-3 font-heading text-[24px] font-bold text-[#17251c] dark:text-white">{value}</p>
      <p className="text-[12.5px] text-[#66736a] dark:text-gray-300">{label}</p>
      {hint ? <p className="mt-0.5 text-[11.5px] font-semibold text-[#1a7f4b] dark:text-[#78c895]">{hint}</p> : null}
    </div>
  );
}

/* ─── Buscador ───────────────────────────────────────────────── */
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

/* ─── Tabla ──────────────────────────────────────────────────── */
export function AdminTable({ head, children, minWidth = 720 }: { head: string[]; children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[12.5px]" style={{ minWidth }}>
        <thead>
          <tr className="text-[#66736a] dark:text-muted-foreground">
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={cn(
                  "bg-[#faf8f1] px-3 py-2.5 font-semibold whitespace-nowrap dark:bg-muted",
                  i === 0 && "first:rounded-l-lg",
                  i === head.length - 1 && "last:rounded-r-lg"
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eef0ec] dark:divide-border">{children}</tbody>
      </table>
    </div>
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

/* ─── Modal ──────────────────────────────────────────────────── */
let openAdminModalCount = 0;
let previousBodyPaddingRight = "";
let previousDocumentOverflow = "";

export function AdminModal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (openAdminModalCount === 0) {
      previousBodyPaddingRight = document.body.style.paddingRight;
      previousDocumentOverflow = document.documentElement.style.overflow;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      // Solo <html>: si <body> también queda en hidden, se vuelve contenedor de
      // scroll y los elementos sticky (sidebar) saltan al inicio de la página.
      document.documentElement.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        const currentPadding = Number.parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
        document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
      }
    }
    openAdminModalCount += 1;

    return () => {
      openAdminModalCount = Math.max(0, openAdminModalCount - 1);
      if (openAdminModalCount === 0) {
        document.body.style.paddingRight = previousBodyPaddingRight;
        document.documentElement.style.overflow = previousDocumentOverflow;
      }
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 dark:bg-black/65"
      onClick={onClose}
    >
      <div
        className={cn("flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-2xl bg-white dark:bg-card dark:border dark:border-border", wide ? "max-w-3xl" : "max-w-lg")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#eef0ec] px-5 py-4 sm:px-6 dark:border-border">
          <h3 className="font-heading text-[18px] font-bold text-[#17251c] dark:text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-[#66736a] hover:bg-[#f4f6f0] dark:text-gray-300 dark:hover:bg-muted"
          >
            <X size={18} />
          </button>
        </div>
        <div data-admin-modal-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>
      </div>
    </div>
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

/* ─── Exportar CSV ───────────────────────────────────────────── */
export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ─── Estado vacío ───────────────────────────────────────────── */
export function AdminEmpty({ text }: { text: string }) {
  return <p className="py-8 text-center text-[13px] text-[#66736a] dark:text-gray-400">{text}</p>;
}

/* ─── Confirmación ───────────────────────────────────────────── */
export function useConfirm() {
  const [pending, setPending] = useState<{ title: string; text: string; action: () => void } | null>(null);
  const dialog = pending ? (
    <AdminModal title={pending.title} onClose={() => setPending(null)}>
      <p className="text-[13.5px] text-[#475467]">{pending.text}</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <GhostButton onClick={() => setPending(null)}>Cancelar</GhostButton>
        <button
          type="button"
          onClick={() => {
            pending.action();
            setPending(null);
          }}
          className="rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-bold text-white hover:bg-red-700"
        >
          Confirmar
        </button>
      </div>
    </AdminModal>
  ) : null;
  return { confirm: setPending, dialog };
}
