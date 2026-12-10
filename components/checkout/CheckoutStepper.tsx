"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const CHECKOUT_STEPS = ["Información", "Envío", "Solicitud"] as const;

export function CheckoutStepper({ current, onSelect }: { current: number; onSelect: (step: number) => void }) {
  return (
    <ol className="mx-auto flex w-full max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-6 sm:gap-3 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Pasos de compra">
      {CHECKOUT_STEPS.map((label, index) => {
        const isCompleted = index < current;
        const isActive = index === current;
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              disabled={!isCompleted}
              onClick={() => {
                if (isCompleted) onSelect(index);
              }}
              className={cn("flex items-center gap-2 text-left transition-opacity", isCompleted ? "cursor-pointer hover:opacity-80" : "cursor-default")}
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12.5px] font-bold transition-all",
                  isActive
                    ? "bg-primary text-white shadow-sm ring-2 ring-primary/20"
                    : isCompleted
                      ? "bg-primary text-white"
                      : "bg-[#e5e8e3] text-[#66736a] dark:bg-[#25362a] dark:text-[#a4b0a7]",
                )}
              >
                {isCompleted ? <Check size={14} className="stroke-[3]" /> : index + 1}
              </span>
              <span
                className={cn(
                  "truncate text-[11px] min-[420px]:text-[12.5px]",
                  isActive
                    ? "font-bold text-[#17251c] dark:text-[#e8efe9]"
                    : isCompleted
                      ? "font-medium text-[#17251c] dark:text-[#c9d4cc]"
                      : "hidden text-[#66736a] min-[420px]:inline dark:text-[#7f9084]",
                )}
              >
                {label}
              </span>
            </button>
            {index < CHECKOUT_STEPS.length - 1 ? (
              <span aria-hidden className={cn("h-0.5 min-w-3 flex-1 transition-colors", index < current ? "bg-primary" : "bg-[#e5e8e3] dark:bg-[#25362a]")} />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
