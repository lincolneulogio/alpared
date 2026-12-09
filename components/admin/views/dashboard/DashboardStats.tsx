import { HandCoins, ShoppingBag, TrendingUp, Users, Wallet } from "lucide-react";
import { AdminStat } from "@/components/admin/ui";
import type { AccountOrder } from "@/lib/store/account-store";
import { formatPEN } from "@/lib/currency";
import { balanceReceivableSoles } from "./operations";
import type { YearlyState } from "./useYearlyReport";

const REPORT_ERROR = "No se pudo cargar el reporte";

interface DashboardStatsProps {
  canOrders: boolean;
  canClients: boolean;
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

export function DashboardStats({ canOrders, canClients, yearly, orders, ordersLoading, clients }: DashboardStatsProps) {
  const { report, loading: yearlyLoading } = yearly;
  const showReport = !yearlyLoading && report;
  const awaitingPayment = orders.filter((order) => order.status === "pendiente").length;
  const pending = orders.filter((o) => o.status === "confirmado" || o.status === "preparando").length;
  const receivable = balanceReceivableSoles(orders);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
      {canOrders ? <>
        <AdminStat icon={<Wallet size={18} />} label="Ventas del año" value={showReport ? formatPEN(report.revenue) : "—"} hint={salesHint(yearly)} />
        <AdminStat icon={<TrendingUp size={18} />} label="Margen del año" value={showReport ? formatPEN(report.margin) : "—"} hint={marginHint(yearly)} />
        <AdminStat icon={<ShoppingBag size={18} />} label="Pedidos recibidos" value={ordersLoading ? "—" : String(orders.length)} hint={ordersLoading ? "Cargando pedidos…" : `${awaitingPayment} esperan adelanto · ${pending} por preparar`} />
        <AdminStat icon={<HandCoins size={18} />} label="Saldos contra entrega" value={ordersLoading ? "—" : formatPEN(receivable.amount)} hint={ordersLoading ? "Cargando pedidos…" : `${receivable.orders} pedidos con saldo por cobrar`} />
      </> : null}
      {canClients ? <AdminStat icon={<Users size={18} />} label="Clientes registrados" value={clients.count === null ? "—" : String(clients.count)} hint={clients.count === null ? (clients.error ? "No se pudo cargar" : "Cargando clientes…") : "Cuentas registradas"} /> : null}
      {!canOrders && !canClients ? <p className="text-sm text-[#66736a]">No hay métricas habilitadas para tu cuenta.</p> : null}
    </div>
  );
}
