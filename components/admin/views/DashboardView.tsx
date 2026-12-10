"use client";

import { AdminCard, useAdminPermission } from "@/components/admin";
import { useAdminAudit } from "@/components/admin/useAdminAudit";
import { OrdersTable } from "@/components/cuenta";
import { useSession } from "@/components/cuenta/SessionContext";
import { adminHref } from "@/lib/admin/navigation";
import { CardLink } from "./dashboard/DashboardBits";
import { DashboardStats } from "./dashboard/DashboardStats";
import { QuickAccessCard } from "./dashboard/QuickAccessCard";
import { SalesByMonthCard } from "./dashboard/SalesByMonthCard";
import { CategoryShareCard, LastOrderCard, StaffActivityCard } from "./dashboard/SideCards";
import { OperationsCard } from "./dashboard/OperationsCard";
import { useClientCount } from "./dashboard/useClientCount";
import { useMonthlyFinance } from "./dashboard/useMonthlyFinance";
import { useYearlyReport } from "./dashboard/useYearlyReport";
import { useAdminOrderSummary } from "./orders/useAdminOrders";

export function DashboardView() {
  const canOrders = useAdminPermission("orders.view");
  const canAnalytics = useAdminPermission("analytics.view");
  const canFinance = useAdminPermission("finance.view");
  const canClients = useAdminPermission("clients.view");
  const canProducts = useAdminPermission("catalog.products.view");
  const { summary, isLoading: ordersLoading } = useAdminOrderSummary(canOrders);
  const recent = summary?.recent ?? [];
  const { role } = useSession();
  const isSuper = role === "SUPERADMIN";
  const { audit } = useAdminAudit(isSuper);
  const clients = useClientCount(canClients);
  const yearly = useYearlyReport(canAnalytics);
  const finance = useMonthlyFinance(canFinance);

  const byStatus = summary?.byStatus;
  const confirmed = byStatus ? byStatus.preparando + byStatus["en-camino"] + byStatus.entregado : 0;
  const shipped = byStatus?.["en-camino"] ?? 0;
  const delivered = byStatus?.entregado ?? 0;

  return (
    <div className="space-y-5">
      <DashboardStats
        canOrders={canOrders}
        canClients={canClients}
        canFinance={canFinance}
        finance={finance}
        yearly={yearly}
        summary={summary}
        ordersLoading={ordersLoading}
        clients={clients}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {canAnalytics ? <SalesByMonthCard yearly={yearly} confirmed={confirmed} shipped={shipped} delivered={delivered} /> : null}
        <QuickAccessCard canOrders={canOrders} canFinance={canFinance} canProducts={canProducts} yearly={yearly} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {canOrders ? <AdminCard title="Pedidos recientes" action={<CardLink href={adminHref("/pedidos")}>Gestionar</CardLink>}>
          <OrdersTable orders={recent} base={adminHref("/pedidos")} />
        </AdminCard> : null}

        <div className="min-w-0 space-y-5">
          {canOrders ? <OperationsCard counts={summary?.byStage} loading={ordersLoading} /> : null}
          {isSuper ? <StaffActivityCard audit={audit} /> : canAnalytics ? <CategoryShareCard yearly={yearly} /> : null}
          {canOrders && recent[0] ? <LastOrderCard order={recent[0]} /> : null}
        </div>
      </div>
    </div>
  );
}
