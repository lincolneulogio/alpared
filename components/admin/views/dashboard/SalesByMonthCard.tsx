"use client";

import { AdminCard } from "@/components/admin/ui";
import { SalesBarChart } from "@/components/admin/ui/SalesBarChart";
import { adminHref } from "@/lib/admin/navigation";
import { CardLink, ChartMessage } from "./DashboardBits";
import type { YearlyState } from "./useYearlyReport";

function SalesBars({ data }: { data: { label: string; value: number }[] }) {
  if (!data.some((item) => item.value > 0)) return <ChartMessage>Sin ventas este año.</ChartMessage>;
  return (
    <div className="h-44" role="img" aria-label="Gráfico de ventas por mes">
      <SalesBarChart data={data} />
    </div>
  );
}

interface SalesByMonthCardProps {
  yearly: YearlyState;
  confirmed: number;
  shipped: number;
  delivered: number;
}

export function SalesByMonthCard({ yearly, confirmed, shipped, delivered }: SalesByMonthCardProps) {
  return (
    <AdminCard
      title="Ventas por mes"
      action={<CardLink href={adminHref("/estadisticas")}>Ver estadísticas</CardLink>}
    >
      {yearly.loading ? (
        <ChartMessage>Cargando ventas…</ChartMessage>
      ) : yearly.error ? (
        <ChartMessage>No se pudo cargar el reporte.</ChartMessage>
      ) : (
        <SalesBars data={yearly.report?.salesByPeriod ?? []} />
      )}
      <div className="mt-4 flex flex-wrap gap-4 border-t border-[#eef0ec] pt-3 text-[12px] dark:border-border">
        <span><strong>Confirmados:</strong> {confirmed}</span>
        <span><strong>Enviados:</strong> {shipped}</span>
        <span><strong>Entregados:</strong> {delivered}</span>
      </div>
    </AdminCard>
  );
}
