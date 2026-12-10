"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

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
export function AdminStat({ icon, label, value, hint, href }: { icon: ReactNode; label: string; value: string; hint?: string; href?: string }) {
  const body = (
    <>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eef3ec] text-primary dark:bg-[#267747]/20 dark:text-[#83c999]">
        {icon}
      </span>
      <p className="mt-3 font-heading text-[24px] font-bold text-[#17251c] dark:text-white">{value}</p>
      <p className="text-[12.5px] text-[#66736a] dark:text-gray-300">{label}</p>
      {hint ? <p className="mt-0.5 text-[11.5px] font-semibold text-[#1a7f4b] dark:text-[#78c895]">{hint}</p> : null}
    </>
  );
  const card = "block rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] dark:border dark:border-border";
  if (!href) return <div className={card}>{body}</div>;
  return (
    <Link
      href={href}
      className={cn(card, "transition hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(0,0,0,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary")}
    >
      {body}
    </Link>
  );
}

/* ─── Estado vacío ───────────────────────────────────────────── */
export function AdminEmpty({ text }: { text: string }) {
  return <p className="py-8 text-center text-[13px] text-[#66736a] dark:text-gray-400">{text}</p>;
}
