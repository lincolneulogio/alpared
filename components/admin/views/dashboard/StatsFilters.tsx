import { CalendarDays } from "lucide-react";
import type { SalesPeriod } from "@/lib/admin/sales-types";
import { cn } from "@/lib/utils";

export const PERIODS: SalesPeriod[] = ["Día", "Semana", "Mes", "Año"];

interface StatsFiltersProps {
  period: SalesPeriod;
  onPeriodChange: (period: SalesPeriod) => void;
  category: string;
  onCategoryChange: (category: string) => void;
  categories: { value: string; label: string }[];
  dateLabel: string;
}

export function StatsFilters({ period, onPeriodChange, category, onCategoryChange, categories, dateLabel }: StatsFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex gap-1 rounded-lg border border-transparent bg-white p-1 shadow-sm dark:border-[#304036] dark:bg-[#17211a]" role="tablist" aria-label="Periodo">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={period === p}
            onClick={() => onPeriodChange(p)}
            className={cn("rounded-md px-4 py-1.5 text-[12.5px] font-bold transition-colors", period === p ? "bg-primary text-white" : "text-[#66736a] dark:text-muted-foreground hover:text-primary dark:hover:text-[#78c895]")}
          >
            {p}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-[12.5px] text-[#66736a] dark:text-muted-foreground">
        Categoría
        <select
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="rounded-lg border border-[#e5e8e3] bg-white px-3 py-2 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-[#304036] dark:bg-[#1b261f] dark:text-[#e8efe9] dark:[color-scheme:dark]"
        >
          <option value="Todas">Todas</option>
          {categories.map(({ value, label }) => (
            <option key={value} value={label}>{label}</option>
          ))}
        </select>
      </label>
      <span className="flex items-center gap-1.5 text-[12px] text-[#66736a] dark:text-muted-foreground">
        <CalendarDays size={14} /> {dateLabel}
      </span>
    </div>
  );
}
