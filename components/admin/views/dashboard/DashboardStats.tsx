import { Coins, HandCoins, ShoppingBag, TrendingUp, Users, Wallet } from "lucide-react";
import { AdminStat } from "@/components/admin/ui";
import { adminHref } from "@/lib/admin/navigation";
import type { AccountOrder } from "@/lib/store/account-store";
import { formatPEN } from "@/lib/currency";
import { pen } from "../finance/types";
import { balanceReceivableSoles } from "./operations";
import type { MonthlyFinance } from "./useMonthlyFinance";
import type { YearlyState } from "./useYearlyReport";

const REPORT_ERROR = "No se pudo cargar el reporte";

interface DashboardStatsProps {
  canOrders: boolean;
  canClients: boolean;
  canFinance: boolean;
  finance: MonthlyFinance;
  yearly: YearlyState;
  orders: AccountOrder[];
  ordersLoading: boolean;
  clients: { count: number | null; error: boolean };
}

function marginHint({ report, error }: YearlyState): string {
  if (error) return REPORT_ERROR;
  if (!report) return "Venta menos costo del productor";
  return [
    report.marginRate === null ? null : `${report.marginRate}% sobre la venta`,
    report.uncostedOrders > 0 ? `${report.uncostedOrders} pedidos sin costo registrado` : null,
  ].filter(Boolean).join(" · ") || "Venta menos costo del productor";
}

function salesHint({ report, error }: YearlyState): string {
  if (error) return REPORT_ERROR;
  if (report?.collectedRevenue != null) {
    return `Artículos pagados, igual que el gráfico. Cobrado en pedidos: ${formatPEN(report.collectedRevenue)}`;
  }
  return "Artículos pagados, igual que el gráfico";
}

function netHint({ statement, loading, error }: MonthlyFinance): string {
  if (error) return "No se pudo cargar Finanzas";
  if (loading || !statement) return "Cargando finanzas…";
  const base = "Ventas − productor − flete − costos fijos − IR";
  return statement.missingCostOrders > 0 ? `${base} · ${statement.missingCostOrders} pedidos sin costo` : base;
}

export function DashboardStats({ canOrders, canClients, canFinance, finance, yearly, orders, ordersLoading, clients }: DashboardStatsProps) {
  const { report, loading: yearlyLoading } = yearly;
  const showReport = !yearlyLoading && report;
  const awaitingPayment = orders.filter((order) => order.status === "pendiente").length;
  const pending = orders.filter((o) => o.status === "confirmado" || o.status === "preparando").length;
  const receivable = balanceReceivableSoles(orders);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
      {canOrders ? <>
        <AdminStat icon={<Wallet size={18} />} href={adminHref("/estadisticas")} label="Ventas del año" value={showReport ? formatPEN(report.revenue) : "—"} hint={salesHint(yearly)} />
        <AdminStat icon={<TrendingUp size={18} />} href={adminHref("/estadisticas")} label="Margen del año" value={showReport ? formatPEN(report.margin) : "—"} hint={marginHint(yearly)} />
        <AdminStat icon={<ShoppingBag size={18} />} href={adminHref("/pedidos")} label="Pedidos recibidos" value={ordersLoading ? "—" : String(orders.length)} hint={ordersLoading ? "Cargando pedidos…" : `${awaitingPayment} esperan adelanto · ${pending} por preparar`} />
        <AdminStat icon={<HandCoins size={18} />} href={adminHref("/pagos")} label="Saldos contra entrega" value={ordersLoading ? "—" : formatPEN(receivable.amount)} hint={ordersLoading ? "Cargando pedidos…" : `${receivable.orders} pedidos con saldo por cobrar`} />
      </> : null}
      {canFinance ? <AdminStat icon={<Coins size={18} />} href={adminHref("/finanzas")} label="Ganancia neta del mes" value={finance.statement ? pen(finance.statement.netResultCents) : "—"} hint={netHint(finance)} /> : null}
      {canClients ? <AdminStat icon={<Users size={18} />} href={adminHref("/clientes")} label="Clientes registrados" value={clients.count === null ? "—" : String(clients.count)} hint={clients.count === null ? (clients.error ? "No se pudo cargar" : "Cargando clientes…") : "Cuentas registradas"} /> : null}
      {!canOrders && !canClients && !canFinance ? <p className="text-sm text-[#66736a]">No hay métricas habilitadas para tu cuenta.</p> : null}
    </div>
  );
}
