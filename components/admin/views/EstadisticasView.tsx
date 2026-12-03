"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Download, TrendingUp, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { formatChartSoles, formatPEN } from "@/lib/currency";
import { AdminCard, AdminStat, PrimaryButton, GhostButton, type AdminBase } from "@/components/admin";
import { downloadExcel } from "@/components/admin/excel";
import { MapaPedidos } from "@/components/mapa/MapaPedidos";
import { type SalesPeriod, type SalesReport } from "@/components/admin/data";
import { api, readApiError } from "@/lib/http";
import { cn } from "@/lib/utils";

const PERIODS: SalesPeriod[] = ["Día", "Semana", "Mes", "Año"];
const PIE_COLORS = ["var(--stats-series-1)", "var(--stats-series-2)", "var(--stats-series-3)", "var(--stats-series-4)"];

const EMPTY_REPORT: SalesReport = {
  dateLabel: "",
  revenue: 0,
  collectedRevenue: null,
  paidCount: 0,
  cancelled: 0,
  averageTicket: 0,
  margin: 0,
  marginRate: null,
  uncostedOrders: 0,
  salesByPeriod: [],
  salesByCategory: [],
  paymentMethods: [],
  productSales: [],
  categories: [],
  mapPoints: [],
};

function marginHint(report: SalesReport): string {
  if (report.uncostedOrders === 0) return "Venta menos el costo del proveedor";
  return `${report.uncostedOrders} pedido${report.uncostedOrders === 1 ? "" : "s"} sin costo de proveedor registrado (no incluido${report.uncostedOrders === 1 ? "" : "s"})`;
}

export function EstadisticasView({ base }: { base: AdminBase }) {
  void base;
  const [period, setPeriod] = useState<SalesPeriod>("Mes");
  const [category, setCategory] = useState("Todas");
  const [report, setReport] = useState<SalesReport>(EMPTY_REPORT);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get("admin/stats", { searchParams: { period, category } })
      .json<SalesReport>()
      .then((nextReport) => {
        if (active) setReport(nextReport);
      })
      .catch(async (error: unknown) => {
        if (active) toast.error(await readApiError(error, "No se pudieron cargar las estadísticas"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period, category]);

  const analytics = report;
  const categories = report.categories;

  const exportSales = () =>
    downloadExcel("ventas", ["Periodo", "Ventas (S/)"], analytics.salesByPeriod.map((item) => [item.label, item.value]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg border border-transparent bg-white p-1 shadow-sm dark:border-[#304036] dark:bg-[#17211a]" role="tablist" aria-label="Periodo">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={period === p}
              onClick={() => setPeriod(p)}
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
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-[#e5e8e3] bg-white px-3 py-2 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-[#304036] dark:bg-[#1b261f] dark:text-[#e8efe9] dark:[color-scheme:dark]"
          >
            <option value="Todas">Todas</option>
            {categories.map(({ value, label }) => (
              <option key={value} value={label}>{label}</option>
            ))}
          </select>
        </label>
        <span className="flex items-center gap-1.5 text-[12px] text-[#66736a] dark:text-muted-foreground">
          <CalendarDays size={14} /> {analytics.dateLabel}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat icon={<Wallet size={18} />} label={`Ingresos · ${period}`} value={loading ? "—" : formatPEN(analytics.revenue)} />
        <AdminStat icon={<Wallet size={18} />} label="Pedidos pagados" value={loading ? "—" : String(analytics.paidCount)} />
        <AdminStat icon={<Wallet size={18} />} label="Pedidos cancelados" value={loading ? "—" : String(analytics.cancelled)} />
        <AdminStat icon={<Wallet size={18} />} label="Ticket promedio" value={loading ? "—" : formatPEN(analytics.averageTicket)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminStat
          icon={<TrendingUp size={18} />}
          label={`Margen · ${period}`}
          value={loading ? "—" : formatPEN(analytics.margin)}
          hint={loading ? undefined : marginHint(analytics)}
        />
        <AdminStat
          icon={<TrendingUp size={18} />}
          label="Margen sobre la venta"
          value={loading || analytics.marginRate === null ? "—" : `${analytics.marginRate}%`}
          hint="Venta cobrada menos el costo del proveedor"
        />
      </div>

      <MapaPedidos
        points={analytics.mapPoints}
        periodLabel={analytics.dateLabel}
        category={category}
        loading={loading}
        base={base}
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
            {analytics.salesByPeriod.some((item) => item.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.salesByPeriod.map((item) => ({ periodo: item.label, ventas: item.value }))} margin={{ top: 4, right: 4, bottom: 0, left: -8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="periodo" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis width={72} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => formatChartSoles(v)} />
                  <Tooltip formatter={(v) => [formatPEN(Number(v)), "Ventas"]} contentStyle={{ border: "1px solid var(--border)", borderRadius: 12, backgroundColor: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} />
                  <Bar dataKey="ventas" fill="var(--stats-bar)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-[12.5px] text-[#66736a] dark:text-muted-foreground">Sin ventas en este período.</div>
            )}
          </div>
        </AdminCard>

        <div className="space-y-5">
          <AdminCard title="Ventas por categoría">
            <div className="h-44" role="img" aria-label="Ventas por categoría">
              {analytics.salesByCategory.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.salesByCategory} dataKey="value" nameKey="label" innerRadius={48} outerRadius={72} paddingAngle={3} strokeWidth={0}>
                      {analytics.salesByCategory.map((item, i) => (
                        <Cell key={item.label} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value}%`, "Participación"]} contentStyle={{ border: "1px solid var(--border)", borderRadius: 12, backgroundColor: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-[12.5px] text-[#66736a] dark:text-muted-foreground">Sin ventas por categoría.</div>
              )}
            </div>
            <ul className="mt-2 space-y-1.5">
              {analytics.salesByCategory.map((item, i) => (
                <li key={item.label} className="flex items-center gap-2 text-[12.5px]">
                  <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="flex-1 font-semibold">{item.label}</span>
                  <strong>{item.value}%</strong>
                </li>
              ))}
            </ul>
          </AdminCard>

          <AdminCard title="Métodos de pago">
            {analytics.paymentMethods.length ? (
              <ul className="space-y-2 text-[12.5px]">
                {analytics.paymentMethods.map(({ label, value }) => (
                  <li key={label} className="flex justify-between">
                    <span>{label}</span>
                    <strong>{value}%</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12.5px] text-[#66736a] dark:text-muted-foreground">Sin pedidos en este período.</p>
            )}
            <PrimaryButton className="mt-4 w-full" onClick={exportSales}>
              <Download size={14} /> Exportar Excel / PDF
            </PrimaryButton>
          </AdminCard>
        </div>
      </div>

      <AdminCard title="Ventas por artículo">
        {analytics.productSales.length ? (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {analytics.productSales.slice(0, 8).map((product) => (
              <div key={product.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#faf8f1] px-3 py-2.5 text-[12.5px] transition-colors dark:border dark:border-[#304036] dark:bg-[#222e26] dark:text-[#e8efe9] dark:hover:bg-[#29382e]">
                <span className="truncate font-semibold">{product.name}</span>
                <span className="font-bold whitespace-nowrap">{product.quantity} uds</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12.5px] text-[#66736a] dark:text-muted-foreground">Sin artículos vendidos en este período.</p>
        )}
      </AdminCard>
    </div>
  );
}
