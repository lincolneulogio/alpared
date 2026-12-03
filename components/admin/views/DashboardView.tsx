"use client";

import { AdminCard, useAdminModuleAccess } from "@/components/admin";
import { useAdminAudit } from "@/components/admin/useAdminAudit";
import { OrdersTable } from "@/components/cuenta";
import { useSession } from "@/components/cuenta/SessionContext";
import { lowStockLines } from "@/lib/admin/inventory-stock";
import { adminHref } from "@/lib/admin/navigation";
import { useAccountOrders } from "@/lib/store/account-store";
import { CardLink } from "./dashboard/DashboardBits";
import { DashboardStats } from "./dashboard/DashboardStats";
import { QuickAccessCard } from "./dashboard/QuickAccessCard";
import { SalesByMonthCard } from "./dashboard/SalesByMonthCard";
import { CategoryShareCard, InventoryAlertsCard, LastOrderCard, StaffActivityCard } from "./dashboard/SideCards";
import { useClientCount } from "./dashboard/useClientCount";
import { useYearlyReport } from "./dashboard/useYearlyReport";
import { useInventorySummary } from "./inventory/useInventorySummary";

export function DashboardView() {
  const canOrders = useAdminModuleAccess("orders");
  const canInventory = useAdminModuleAccess("inventory");
  const canClients = useAdminModuleAccess("clients");
  const canProducts = useAdminModuleAccess("products");
  const { orders, isLoading: ordersLoading } = useAccountOrders({ enabled: canOrders });
  const { role } = useSession();
  const isSuper = role === "SUPERADMIN";
  const { audit } = useAdminAudit(isSuper);
  const inventory = useInventorySummary(canInventory);
  const clients = useClientCount(canClients);
  const yearly = useYearlyReport(canOrders);

  const confirmed = orders.filter((o) => o.status === "preparando" || o.status === "en-camino" || o.status === "entregado").length;
  const shipped = orders.filter((o) => o.status === "en-camino").length;
  const delivered = orders.filter((o) => o.status === "entregado").length;
  const lowStock = lowStockLines(inventory.products ?? [], inventory.minStock);

  return (
    <div className="space-y-5">
      <DashboardStats
        canOrders={canOrders}
        canInventory={canInventory}
        canClients={canClients}
        yearly={yearly}
        orders={orders}
        ordersLoading={ordersLoading}
        inventory={inventory}
        clients={clients}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {canOrders ? <SalesByMonthCard yearly={yearly} confirmed={confirmed} shipped={shipped} delivered={delivered} /> : null}
        <QuickAccessCard canOrders={canOrders} canInventory={canInventory} canProducts={canProducts} yearly={yearly} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {canOrders ? <AdminCard title="Pedidos recientes" action={<CardLink href={adminHref("/pedidos")}>Gestionar</CardLink>}>
          <OrdersTable orders={orders.slice(0, 5)} base={adminHref("/pedidos")} />
        </AdminCard> : null}

        <div className="min-w-0 space-y-5">
          {canInventory ? <InventoryAlertsCard lowStock={lowStock} /> : null}
          {isSuper ? <StaffActivityCard audit={audit} /> : canOrders ? <CategoryShareCard yearly={yearly} /> : null}
          {canOrders && orders[0] ? <LastOrderCard order={orders[0]} /> : null}
        </div>
      </div>
    </div>
  );
}
