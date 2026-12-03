"use client";

import { Download } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { AdminCard, PrimaryButton } from "@/components/admin/ui";
import { CHART_TOOLTIP_STYLE } from "@/components/admin/ui/SalesBarChart";
import type { SalesReport } from "@/lib/admin/sales-types";

const PIE_COLORS = ["var(--stats-series-1)", "var(--stats-series-2)", "var(--stats-series-3)", "var(--stats-series-4)"];

const EMPTY_TEXT = "text-[12.5px] text-[#66736a] dark:text-muted-foreground";

export function CategoryPieCard({ data }: { data: SalesReport["salesByCategory"] }) {
  return (
    <AdminCard title="Ventas por categoría">
      <div className="h-44" role="img" aria-label="Ventas por categoría">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="label" innerRadius={48} outerRadius={72} paddingAngle={3} strokeWidth={0}>
                {data.map((item, i) => (
                  <Cell key={item.label} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`${value}%`, "Participación"]} contentStyle={CHART_TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className={`flex h-full items-center justify-center ${EMPTY_TEXT}`}>Sin ventas por categoría.</div>
        )}
      </div>
      <ul className="mt-2 space-y-1.5">
        {data.map((item, i) => (
          <li key={item.label} className="flex items-center gap-2 text-[12.5px]">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
            <span className="flex-1 font-semibold">{item.label}</span>
            <strong>{item.value}%</strong>
          </li>
        ))}
      </ul>
    </AdminCard>
  );
}

export function PaymentMethodsCard({ methods, onExport }: { methods: SalesReport["paymentMethods"]; onExport: () => void }) {
  return (
    <AdminCard title="Métodos de pago">
      {methods.length ? (
        <ul className="space-y-2 text-[12.5px]">
          {methods.map(({ label, value }) => (
            <li key={label} className="flex justify-between">
              <span>{label}</span>
              <strong>{value}%</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p className={EMPTY_TEXT}>Sin pedidos en este período.</p>
      )}
      <PrimaryButton className="mt-4 w-full" onClick={onExport}>
        <Download size={14} /> Exportar Excel / PDF
      </PrimaryButton>
    </AdminCard>
  );
}

export function ProductSalesCard({ products }: { products: SalesReport["productSales"] }) {
  return (
    <AdminCard title="Ventas por artículo">
      {products.length ? (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {products.slice(0, 8).map((product) => (
            <div key={product.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#faf8f1] px-3 py-2.5 text-[12.5px] transition-colors dark:border dark:border-[#304036] dark:bg-[#222e26] dark:text-[#e8efe9] dark:hover:bg-[#29382e]">
              <span className="truncate font-semibold">{product.name}</span>
              <span className="font-bold whitespace-nowrap">{product.quantity} uds</span>
            </div>
          ))}
        </div>
      ) : (
        <p className={EMPTY_TEXT}>Sin artículos vendidos en este período.</p>
      )}
    </AdminCard>
  );
}
