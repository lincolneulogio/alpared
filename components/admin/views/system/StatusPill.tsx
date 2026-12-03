import { cn } from "@/lib/utils";

/** Píldora verde/gris para estados activo-inactivo o publicado-oculto. */
export function StatusPill({ active, activeLabel, inactiveLabel }: { active: boolean; activeLabel: string; inactiveLabel: string }): React.JSX.Element {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", active ? "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:bg-emerald-500/15 dark:text-[#78c895]" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-500/15 dark:text-zinc-300")}>
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}
