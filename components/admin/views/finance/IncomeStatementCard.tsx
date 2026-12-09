import { AdminCard } from "@/components/admin/ui";
import type { IncomeStatement } from "@/lib/finance/statement";
import { cn } from "@/lib/utils";
import { pen } from "./types";

function Line({ label, value, strong, negative }: { label: string; value: number; strong?: boolean; negative?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-2 py-1", strong && "border-t border-[#eef0ec] pt-2 font-bold dark:border-border")}>
      <dt className={strong ? undefined : "text-[#66736a] dark:text-gray-300"}>{label}</dt>
      <dd className={cn(value < 0 && "text-red-600 dark:text-red-300")}>{negative && value > 0 ? `− ${pen(value)}` : pen(value)}</dd>
    </div>
  );
}

/** Estado de resultados del mes (plan de negocios, cap. IV). */
export function IncomeStatementCard({ statement, taxRate }: { statement: IncomeStatement; taxRate: number }) {
  return (
    <AdminCard title="Estado de resultados del mes">
      <p className="mb-3 text-[12px] text-[#66736a] dark:text-gray-300">
        {statement.orders} pedidos con adelanto confirmado · {statement.animals} animales.
        {statement.estimatedLogisticsOrders > 0 ? ` El flete de ${statement.estimatedLogisticsOrders} pedidos es estimado.` : ""}
        {statement.missingCostOrders > 0 ? ` ${statement.missingCostOrders} pedidos sin precio del productor no se incluyen.` : ""}
      </p>
      <dl className="text-[13px]">
        <Line label="Ventas" value={statement.revenueCents} />
        <Line label="Compra de animales a productores" value={statement.supplierCostCents} negative />
        <Line label="Margen comercial" value={statement.grossMarginCents} strong />
        <Line label="Flete y SENASA" value={statement.logisticsCostCents} negative />
        <Line label="Margen de contribución" value={statement.contributionCents} strong />
        <Line label="Costos fijos" value={statement.fixedCostsCents} negative />
        <Line label="Resultado antes de impuestos" value={statement.resultBeforeTaxCents} strong />
        <Line label={`Impuesto a la Renta estimado (${taxRate} %)`} value={statement.incomeTaxCents} negative />
        <Line label="Resultado neto estimado" value={statement.netResultCents} strong />
      </dl>
      <p className="mt-3 text-[11.5px] text-[#66736a] dark:text-gray-300">
        La venta de animales vivos está exonerada de IGV. El Impuesto a la Renta es una estimación: valídalo con el contador según el régimen (p. ej. RMT).
      </p>
    </AdminCard>
  );
}
