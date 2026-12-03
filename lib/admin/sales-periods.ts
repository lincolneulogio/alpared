import type { SalesPeriod } from "@/lib/admin/sales-types";

export const CATEGORY_LABELS: Record<string, string> = {
  alpacas: "Camélidos",
  camelidos: "Camélidos",
  ovejas: "Ovinos",
  ovinos: "Ovinos",
};

export function normalizeCategory(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function categoryLabel(slug: string): string {
  return CATEGORY_LABELS[slug] ?? slug.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function parseOrderDate(dateISO: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateISO);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function startOfPeriod(date: Date, period: SalesPeriod): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (period === "Semana") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  } else if (period === "Mes") {
    start.setDate(1);
  } else if (period === "Año") {
    start.setMonth(0, 1);
  }
  return start;
}

export function nextPeriod(start: Date, period: SalesPeriod): Date {
  const end = new Date(start);
  if (period === "Día") end.setDate(end.getDate() + 1);
  else if (period === "Semana") end.setDate(end.getDate() + 7);
  else if (period === "Mes") end.setMonth(end.getMonth() + 1);
  else end.setFullYear(end.getFullYear() + 1);
  return end;
}

export function periodLabel(start: Date, end: Date, period: SalesPeriod): string {
  const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("es-PE", options).format(date);
  if (period === "Día") return formatDate(start, { day: "numeric", month: "long", year: "numeric" });
  if (period === "Semana") {
    const lastDay = new Date(end);
    lastDay.setDate(lastDay.getDate() - 1);
    return `${formatDate(start, { day: "numeric", month: "short" })} – ${formatDate(lastDay, { day: "numeric", month: "short", year: "numeric" })}`;
  }
  if (period === "Mes") return formatDate(start, { month: "long", year: "numeric" });
  return String(start.getFullYear());
}

export interface PeriodBucket {
  label: string;
  start: Date;
  end: Date;
}

/** Divide el periodo en las barras del gráfico (días, semanas o meses según el periodo). */
export function periodBuckets(start: Date, period: SalesPeriod): PeriodBucket[] {
  const daysInMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const count = period === "Día" ? 1 : period === "Semana" ? 7 : period === "Año" ? 12 : Math.ceil(daysInMonth / 7);
  return Array.from({ length: count }, (_, index) => {
    if (period === "Año") {
      const bucketStart = new Date(start.getFullYear(), index, 1);
      return {
        label: new Intl.DateTimeFormat("es-PE", { month: "short" }).format(bucketStart),
        start: bucketStart,
        end: new Date(start.getFullYear(), index + 1, 1),
      };
    }
    if (period === "Mes") {
      return {
        label: `${index * 7 + 1}–${Math.min(index * 7 + 7, daysInMonth)}`,
        start: new Date(start.getFullYear(), start.getMonth(), index * 7 + 1),
        end: new Date(start.getFullYear(), start.getMonth(), index * 7 + 8),
      };
    }
    const bucketStart = period === "Semana"
      ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
      : start;
    const options: Intl.DateTimeFormatOptions = period === "Semana"
      ? { weekday: "short", day: "numeric" }
      : { day: "numeric", month: "short" };
    return {
      label: new Intl.DateTimeFormat("es-PE", options).format(bucketStart),
      start: bucketStart,
      end: new Date(bucketStart.getFullYear(), bucketStart.getMonth(), bucketStart.getDate() + 1),
    };
  });
}
