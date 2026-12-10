"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";

export const inputClass =
  "w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 text-[13px] text-[#17251c] placeholder:text-[#929b94] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none dark:bg-input dark:text-[#e8efe9] dark:border-[#304036] dark:placeholder:text-[#a4b0a7]";

export const readOnlyInputClass = "cursor-not-allowed bg-[#f1f3f0] dark:bg-muted";

export const cardClass = "rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-6 dark:bg-card";

export const primaryButtonClass =
  "inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-[13.5px] font-bold text-white shadow-sm transition-all hover:bg-primary-hover hover:gap-3";

export const backButtonClass =
  "inline-flex items-center gap-2 rounded-lg border border-[#e5e8e3] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#17251c] transition-colors hover:bg-[#f6f7f5] dark:border-[#304036] dark:bg-card dark:text-[#e8efe9]";

export const noticeClass = "rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-200";

export function SectionTitle({ icon: Icon, step, title, subtitle }: { icon: LucideIcon; step: string; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon size={19} className="text-primary dark:text-[#78c895]" />
      <div>
        <h2 className="text-[14px] font-bold text-[#17251c] dark:text-[#e8efe9]">
          {step}. {title}
        </h2>
        <p className="text-[12px] text-[#66736a] dark:text-[#a4b0a7]">{subtitle}</p>
      </div>
    </div>
  );
}

/** Contenedor animado de cada paso del checkout. */
export function StepPanel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="space-y-5"
    >
      {children}
    </motion.div>
  );
}
