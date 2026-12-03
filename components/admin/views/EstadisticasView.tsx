"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { AdminCard, GhostButton } from "@/components/admin/ui";
import { SalesBarChart } from "@/components/admin/ui/SalesBarChart";
import { downloadExcel } from "@/components/admin/excel";
import { MapaPedidos } from "@/components/mapa/MapaPedidos";
import type { SalesPeriod } from "@/lib/admin/sales-types";
import { StatsFilters } from "./dashboard/StatsFilters";
import { StatsKpis } from "./dashboard/StatsKpis";
import { CategoryPieCard, PaymentMethodsCard, ProductSalesCard } from "./dashboard/StatsSideCards";
import { useSalesReport } from "./dashboard/useSalesReport";

export function EstadisticasView() {
  const [period, setPeriod] = useState<SalesPeriod>("Mes");
  const [category, setCategory] = useState("Todas");
  const { report, loading } = useSalesReport(period, category);

  const exportSales = () =>
    downloadExcel("ventas", ["Periodo", "Ventas (S/)"], report.salesByPeriod.map((item) => [item.label, item.value]));

  return (
    <div className="space-y-5">
      <StatsFilters
        period={period}
        onPeriodChange={setPeriod}
        category={category}
        onCategoryChange={setCategory}
        categories={report.categories}
        dateLabel={report.dateLabel}
      />

      <StatsKpis report={report} period={period} loading={loading} />

      <MapaPedidos
        points={report.mapPoints}
        periodLabel={report.dateLabel}
        category={category}
        loading={loading}
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <AdminCard
          title={`Evolución de ventas · ${category}`}
          action={
            <div className="flex gap-2">
              <GhostButton className="px-3 py-1.5 text-[12px] dark:hover:text-[#78c895]" onClick={exportSales}>
                <Download size={13} /> Excel
              </GhostButton>
              <GhostButton className="px-3 py-1.5 text-[12px] dark:hover:text-[#78c895]" onClick={() => window.print()}>
                Imprimir
              </GhostButton>
            </div>
          }
        >
          <div className="h-56 dark:h-72" role="img" aria-label="Evolución de ventas">
            {report.salesByPeriod.some((item) => item.value > 0) ? (
              <SalesBarChart data={report.salesByPeriod} leftMargin={-8} />
            ) : (
              <div className="flex h-full items-center justify-center text-[12.5px] text-[#66736a] dark:text-muted-foreground">Sin ventas en este período.</div>
            )}
          </div>
        </AdminCard>

        <div className="space-y-5">
          <CategoryPieCard data={report.salesByCategory} />
          <PaymentMethodsCard methods={report.paymentMethods} onExport={exportSales} />
        </div>
      </div>

      <ProductSalesCard products={report.productSales} />
    </div>
  );
}
