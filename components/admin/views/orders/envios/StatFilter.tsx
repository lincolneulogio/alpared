import type { ReactNode } from "react";
import { AdminStat } from "@/components/admin";
import { cn } from "@/lib/utils";

interface StatFilterProps {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
}

export function StatFilter({ active, onClick, icon, label, value, hint }: StatFilterProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      aria-pressed={active}
      className={cn("cursor-pointer rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary", active && "ring-2 ring-primary")}
    >
      <AdminStat icon={icon} label={label} value={value} hint={hint ?? (active ? "Filtro activo" : "Filtrar lista")} />
    </div>
  );
}
