import { TrendingUp, Wallet } from "lucide-react";
import { AdminStat } from "@/components/admin/ui";
import type { SalesPeriod, SalesReport } from "@/lib/admin/sales-types";
import { formatPEN } from "@/lib/currency";

function marginHint(report: SalesReport): string {
  if (report.uncostedOrders === 0) return "Venta menos el costo del proveedor";
  return `${report.uncostedOrders} pedido${report.uncostedOrders === 1 ? "" : "s"} sin costo de proveedor registrado (no incluido${report.uncostedOrders === 1 ? "" : "s"})`;
}

export function StatsKpis({ report, period, loading }: { report: SalesReport; period: SalesPeriod; loading: boolean }) {
  const money = (value: number) => (loading ? "—" : formatPEN(value));
  const count = (value: number) => (loading ? "—" : String(value));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat icon={<Wallet size={18} />} label={`Ingresos · ${period}`} value={money(report.revenue)} />
        <AdminStat icon={<Wallet size={18} />} label="Pedidos pagados" value={count(report.paidCount)} />
        <AdminStat icon={<Wallet size={18} />} label="Pedidos cancelados" value={count(report.cancelled)} />
        <AdminStat icon={<Wallet size={18} />} label="Ticket promedio" value={money(report.averageTicket)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <AdminStat
          icon={<TrendingUp size={18} />}
          label={`Margen · ${period}`}
          value={money(report.margin)}
          hint={loading ? undefined : marginHint(report)}
        />
        <AdminStat
          icon={<TrendingUp size={18} />}
          label="Margen sobre la venta"
          value={loading || report.marginRate === null ? "—" : `${report.marginRate}%`}
          hint="Venta cobrada menos el costo del proveedor"
        />
      </div>
    </>
  );
}
