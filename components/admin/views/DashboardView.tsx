"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Package, ShoppingBag, Users, Wallet, Flame, Plus, ClipboardList, Boxes, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { orderBy } from "es-toolkit";

import { formatChartSoles, formatPEN } from "@/lib/currency";
import { AdminCard, AdminStat, type AdminBase, useAdminModuleAccess } from "@/components/admin";
import { useAdminAudit } from "@/components/admin/useAdminAudit";
import { type SalesReport } from "@/components/admin/data";
import { OrdersTable, StatusBadge } from "@/components/cuenta";
import { useSession } from "@/components/cuenta/SessionContext";
import { useAccountOrders } from "@/lib/store/account-store";
import { api } from "@/lib/http";

function SalesBars({ data }: { data: { label: string; value: number }[] }) {
  if (!data.some((item) => item.value > 0)) {
    return <div className="flex h-44 items-center justify-center text-[12.5px] text-[#66736a] dark:text-gray-300">Sin ventas este año.</div>;
  }

  return (
    <div className="h-44" role="img" aria-label="Gráfico de ventas por mes">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data.map((d) => ({ mes: d.label, ventas: d.value }))} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
          <YAxis width={72} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => formatChartSoles(v)} />
          <Tooltip formatter={(v) => [formatPEN(Number(v)), "Ventas"]} contentStyle={{ border: "1px solid var(--border)", borderRadius: 12, backgroundColor: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 }} />
          <Bar dataKey="ventas" fill="var(--stats-bar)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface InventoryVariant {
  id: string;
  name: string;
  stock: number;
  isActive: boolean;
}

interface InventoryProduct {
  id: string;
  name: string;
  stock: number;
  variants: InventoryVariant[];
}

function sellableStock(product: InventoryProduct): number {
  const active = product.variants.filter((variant) => variant.isActive);
  if (active.length === 0) return product.stock;
  return active.reduce((total, variant) => total + variant.stock, 0);
}

interface InventoryResponse {
  products: InventoryProduct[];
  minStock: number;
}

interface ClientSummary {
  id: string;
}

export function DashboardView({ base }: { base: AdminBase }) {
  const canOrders = useAdminModuleAccess("orders");
  const { orders, isLoading: ordersLoading } = useAccountOrders({ enabled: canOrders });
  const canInventory = useAdminModuleAccess("inventory");
  const canClients = useAdminModuleAccess("clients");
  const canProducts = useAdminModuleAccess("products");
  const { role } = useSession();
  const isSuper = role === "SUPERADMIN";
  const { audit } = useAdminAudit(isSuper);
  const [inventory, setInventory] = useState<InventoryProduct[] | null>(null);
  const [minStock, setMinStock] = useState(7);
  const [inventoryLoadError, setInventoryLoadError] = useState(false);
  const [clientCount, setClientCount] = useState<number | null>(null);
  const [clientsLoadError, setClientsLoadError] = useState(false);
  const [yearlyReport, setYearlyReport] = useState<SalesReport | null>(null);
  const [yearlyLoading, setYearlyLoading] = useState(false);
  const [yearlyError, setYearlyError] = useState(false);

  useEffect(() => {
    let active = true;

    if (canInventory) {
      setInventory(null);
      setInventoryLoadError(false);
      api.get("admin/inventory").json<InventoryResponse>()
        .then((data) => {
          if (!active) return;
          setInventory(data.products.map((product) => ({ ...product, variants: product.variants ?? [] })));
          setMinStock(data.minStock);
        })
        .catch(() => {
          if (active) setInventoryLoadError(true);
        });
    } else {
      setInventory(null);
      setInventoryLoadError(false);
    }

    if (canClients) {
      setClientCount(null);
      setClientsLoadError(false);
      api.get("admin/clients").json<ClientSummary[]>()
        .then((clients) => {
          if (active) setClientCount(clients.length);
        })
        .catch(() => {
          if (active) setClientsLoadError(true);
        });
    } else {
      setClientCount(null);
      setClientsLoadError(false);
    }

    return () => {
      active = false;
    };
  }, [canClients, canInventory]);

  useEffect(() => {
    if (!canOrders) {
      setYearlyReport(null);
      setYearlyError(false);
      return;
    }
    let active = true;
    setYearlyLoading(true);
    setYearlyError(false);
    api.get("admin/stats", { searchParams: { period: "Año", category: "Todas" } })
      .json<SalesReport>()
      .then((report) => {
        if (active) setYearlyReport(report);
      })
      .catch(() => {
        if (active) setYearlyError(true);
      })
      .finally(() => {
        if (active) setYearlyLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canOrders]);

  const awaitingPayment = orders.filter((order) => order.status === "pendiente").length;
  const pending = orders.filter((o) => o.status === "confirmado" || o.status === "preparando").length;
  const confirmed = orders.filter((o) => o.status === "preparando" || o.status === "en-camino" || o.status === "entregado").length;
  const shipped = orders.filter((o) => o.status === "en-camino").length;
  const delivered = orders.filter((o) => o.status === "entregado").length;
  const activeProducts = inventory?.length ?? 0;
  const lowStockRaw = (inventory ?? []).flatMap((product) => {
    const activeVariants = product.variants.filter((variant) => variant.isActive);
    if (activeVariants.length > 0) {
      return activeVariants
        .filter((variant) => variant.stock <= minStock)
        .map((variant) => ({ id: variant.id, name: `${product.name} · ${variant.name}`, stock: variant.stock }));
    }
    return product.stock <= minStock ? [{ id: product.id, name: product.name, stock: product.stock }] : [];
  });
  /* orderBy (es-toolkit): muestra primero los más críticos */
  const lowStock = orderBy(lowStockRaw, [(product) => product.stock], ["asc"]);
  const outOfStock = (inventory ?? []).filter((product) => sellableStock(product) === 0);
  const yearlySales = !yearlyLoading && yearlyReport ? formatPEN(yearlyReport.revenue) : "—";
  const yearlyHint = yearlyError
    ? "No se pudo cargar el reporte"
    : yearlyReport?.collectedRevenue != null
      ? `Artículos pagados, igual que el gráfico. Cobrado en pedidos: ${formatPEN(yearlyReport.collectedRevenue)}`
      : "Artículos pagados, igual que el gráfico";
  const yearlyMargin = !yearlyLoading && yearlyReport ? formatPEN(yearlyReport.margin) : "—";
  const yearlyMarginHint = yearlyError
    ? "No se pudo cargar el reporte"
    : !yearlyReport
      ? "Venta menos costo del proveedor"
      : [
          yearlyReport.marginRate === null ? null : `${yearlyReport.marginRate}% sobre la venta`,
          yearlyReport.uncostedOrders > 0 ? `${yearlyReport.uncostedOrders} pedidos sin costo registrado` : null,
        ].filter(Boolean).join(" · ") || "Venta menos costo del proveedor";
  const quickLinks = [
    { module: "suppliers", href: `${base}/proveedores`, icon: <Plus size={15} />, label: "Crear artículo" },
    { module: "orders", href: `${base}/pedidos`, icon: <ClipboardList size={15} />, label: "Revisar pedidos" },
    { module: "inventory", href: `${base}/inventario`, icon: <Boxes size={15} />, label: "Registrar stock" },
  ].filter(({ module }) => module === "suppliers" ? canProducts : module === "orders" ? canOrders : canInventory);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        {canOrders ? <>
          <AdminStat icon={<Wallet size={18} />} label="Ventas del año" value={yearlySales} hint={yearlyHint} />
          <AdminStat icon={<TrendingUp size={18} />} label="Margen del año" value={yearlyMargin} hint={yearlyMarginHint} />
          <AdminStat icon={<ShoppingBag size={18} />} label="Pedidos recibidos" value={ordersLoading ? "—" : String(orders.length)} hint={ordersLoading ? "Cargando pedidos…" : `${awaitingPayment} esperan pago · ${pending} por preparar`} />
        </> : null}
        {canInventory ? <AdminStat icon={<Package size={18} />} label="Artículos en inventario" value={inventory ? String(activeProducts) : "—"} hint={inventory ? `${outOfStock.length} agotados` : inventoryLoadError ? "No se pudo cargar" : "Cargando inventario…"} /> : null}
        {canClients ? <AdminStat icon={<Users size={18} />} label="Clientes registrados" value={clientCount === null ? "—" : String(clientCount)} hint={clientCount === null ? (clientsLoadError ? "No se pudo cargar" : "Cargando clientes…") : "Cuentas registradas"} /> : null}
        {!canOrders && !canInventory && !canClients ? <p className="text-sm text-[#66736a]">No hay métricas habilitadas para tu cuenta.</p> : null}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {canOrders ? <AdminCard
          title="Ventas por mes"
          action={
            <Link href={`${base}/estadisticas`} className="inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline dark:text-[#78c895]">
              Ver estadísticas <ArrowRight size={13} />
            </Link>
          }
        >
          {yearlyLoading ? (
            <div className="flex h-44 items-center justify-center text-[12.5px] text-[#66736a] dark:text-gray-300">Cargando ventas…</div>
          ) : yearlyError ? (
            <div className="flex h-44 items-center justify-center text-[12.5px] text-[#66736a] dark:text-gray-300">No se pudo cargar el reporte.</div>
          ) : (
            <SalesBars data={yearlyReport?.salesByPeriod ?? []} />
          )}
          <div className="mt-4 flex flex-wrap gap-4 border-t border-[#eef0ec] pt-3 text-[12px] dark:border-border">
            <span><strong>Confirmados:</strong> {confirmed}</span>
            <span><strong>Enviados:</strong> {shipped}</span>
            <span><strong>Entregados:</strong> {delivered}</span>
          </div>
        </AdminCard> : null}

        <AdminCard title="Accesos rápidos">
          <div className="grid gap-2">
            {quickLinks.map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className="flex items-center gap-2.5 rounded-lg border border-[#e5e8e3] px-4 py-3 text-[13px] font-bold transition-colors hover:border-primary hover:text-primary dark:border-border dark:hover:text-[#78c895]"
              >
                <span className="text-primary">{a.icon}</span>
                {a.label}
              </Link>
            ))}
            {quickLinks.length === 0 ? <p className="text-[12px] text-[#66736a]">No hay accesos operativos habilitados.</p> : null}
          </div>
          {canOrders ? <div className="mt-4">
            <p className="flex items-center gap-1.5 text-[12.5px] font-bold">
              <Flame size={14} className="text-accent" /> Más vendidos este año
            </p>
            <ul className="mt-2 space-y-1.5 text-[12.5px]">
              {yearlyLoading ? <li className="text-[12.5px] text-[#66736a] dark:text-gray-300">Cargando ventas…</li> : null}
              {!yearlyLoading && !yearlyError ? (yearlyReport?.productSales ?? []).slice(0, 3).map((product, i) => (
                <li key={product.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{i + 1}. {product.name}</span>
                  <span className="font-bold">{product.quantity} uds</span>
                </li>
              )) : null}
              {!yearlyLoading && !yearlyError && (yearlyReport?.productSales.length ?? 0) === 0 ? <li className="text-[12.5px] text-[#66736a] dark:text-gray-300">Sin ventas este año.</li> : null}
              {yearlyError ? <li className="text-[12.5px] text-[#66736a] dark:text-gray-300">No se pudo cargar el reporte.</li> : null}
            </ul>
          </div> : null}
        </AdminCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {canOrders ? <AdminCard
          title="Pedidos recientes"
          action={
            <Link href={`${base}/pedidos`} className="inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline dark:text-[#78c895]">
              Gestionar <ArrowRight size={13} />
            </Link>
          }
        >
          <OrdersTable orders={orders.slice(0, 5)} base={`${base}/pedidos`} />
        </AdminCard> : null}

        <div className="min-w-0 space-y-5">
          {canInventory ? <AdminCard title="Alertas de inventario">
            <ul className="space-y-2.5">
              {lowStock.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="truncate font-semibold">{p.name}</span>
                  <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600">
                    {p.stock} disp.
                  </span>
                </li>
              ))}
              {lowStock.length === 0 ? <li className="text-[12.5px] text-[#66736a] dark:text-gray-300">Sin alertas.</li> : null}
            </ul>
          </AdminCard> : null}

          {isSuper ? (
            <AdminCard title="Actividad del personal">
              <ul className="space-y-2.5 text-[12.5px]">
                {audit.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <p className="font-semibold">{a.user}</p>
                    <p className="text-[#66736a] dark:text-gray-300">{a.action}</p>
                    <p className="text-[11px] text-[#929b94] dark:text-gray-400">{a.date}</p>
                  </li>
                ))}
                {audit.length === 0 ? <li className="text-[#66736a] dark:text-gray-300">Sin actividad registrada.</li> : null}
              </ul>
              <Link href={`${base}/auditoria`} className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline dark:text-[#78c895]">
                Ver auditoría <ArrowRight size={13} />
              </Link>
            </AdminCard>
          ) : canOrders ? (
            <AdminCard title="Por categoría">
              <ul className="space-y-2">
                {yearlyLoading ? <li className="text-[12.5px] text-[#66736a] dark:text-gray-300">Cargando ventas…</li> : null}
                {!yearlyLoading && !yearlyError ? (yearlyReport?.salesByCategory ?? []).map((category) => (
                  <li key={category.label} className="text-[12.5px]">
                    <p className="flex justify-between">
                      <span className="font-semibold">{category.label}</span>
                      <span className="font-bold">{category.value}%</span>
                    </p>
                    <div className="mt-1 h-2 rounded-full bg-[#f4f6f0]">
                      <div className="h-2 rounded-full bg-accent" style={{ width: `${category.value}%` }} />
                    </div>
                  </li>
                )) : null}
                {!yearlyLoading && !yearlyError && (yearlyReport?.salesByCategory.length ?? 0) === 0 ? <li className="text-[12.5px] text-[#66736a] dark:text-gray-300">Sin ventas este año.</li> : null}
                {yearlyError ? <li className="text-[12.5px] text-[#66736a] dark:text-gray-300">No se pudo cargar el reporte.</li> : null}
              </ul>
            </AdminCard>
          ) : null}

          {canOrders && orders[0] ? (
            <AdminCard title="Último pedido">
              <p className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13px] font-bold">
                <span className="min-w-0 break-all">#{orders[0].id}</span>
                <StatusBadge status={orders[0].status} />
              </p>
            </AdminCard>
          ) : null}
        </div>
      </div>
    </div>
  );
}
