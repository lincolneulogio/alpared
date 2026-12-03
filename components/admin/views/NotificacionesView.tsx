"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Check } from "lucide-react";
import { toast } from "sonner";
import { AdminCard, GhostButton, type AdminBase, useAdminModuleAccess } from "@/components/admin";
import { TYPE_META } from "@/components/cuenta";
import { useAccountOrders } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";
import { formatPEN } from "@/lib/currency";
import { api } from "@/lib/http";

interface InventoryProduct {
  id: string;
  name: string;
  stock: number;
}

interface InventoryResponse {
  products: InventoryProduct[];
  minStock: number;
}

interface NotificationItem {
  id: string;
  type: "pedidos" | "sistema";
  title: string;
  text: string;
  href: string;
}

export function NotificacionesAdminView({ base }: { base: AdminBase }) {
  const canOrders = useAdminModuleAccess("orders");
  const canInventory = useAdminModuleAccess("inventory");
  const { orders, isLoading: ordersLoading } = useAccountOrders({ enabled: canOrders });
  const [inventory, setInventory] = useState<InventoryProduct[]>([]);
  const [minStock, setMinStock] = useState(7);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [inventoryError, setInventoryError] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [readsLoading, setReadsLoading] = useState(true);
  const [savingReads, setSavingReads] = useState(false);

  useEffect(() => {
    if (!canInventory) {
      setInventory([]);
      setInventoryLoading(false);
      setInventoryError(false);
      return;
    }

    let cancelled = false;
    setInventoryLoading(true);
    setInventoryError(false);
    api.get("admin/inventory").json<InventoryResponse>()
      .then((data) => {
        if (!cancelled) {
          setInventory(data.products);
          setMinStock(data.minStock);
        }
      })
      .catch(() => {
        if (!cancelled) setInventoryError(true);
      })
      .finally(() => {
        if (!cancelled) setInventoryLoading(false);
      });
    return () => { cancelled = true; };
  }, [canInventory]);

  useEffect(() => {
    let cancelled = false;
    api.get("admin/notifications").json<{ ids: string[] }>()
      .then(({ ids }) => {
        if (!cancelled) setReadIds(new Set(ids));
      })
      .catch(() => {
        if (!cancelled) toast.error("No se pudo cargar el estado de lectura.");
      })
      .finally(() => {
        if (!cancelled) setReadsLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const pendingPay = canOrders ? orders.filter((order) => order.paymentStatus === "pendiente") : [];
  const lowStock = canInventory ? inventory.filter((product) => product.stock <= minStock) : [];
  const items: NotificationItem[] = [
    ...pendingPay.slice(0, 3).map((order) => ({
      id: `pay-${order.id}`,
      type: "pedidos" as const,
      title: `Pago pendiente · ${order.number}`,
      text: `${order.buyerName} · ${formatPEN(order.total)} · pago pendiente de revisión.`,
      href: `${base}/pedidos/${order.id}`,
    })),
    ...lowStock.map((product) => ({
      id: `stock-${product.id}-${product.stock}`,
      type: "sistema" as const,
      title: product.stock === 0 ? `Sin stock · ${product.name}` : `Stock bajo · ${product.name}`,
      text: product.stock === 0
        ? `Sin unidades disponibles. El umbral de alerta es ${minStock}.`
        : `Quedan ${product.stock} unidades. El umbral de alerta es ${minStock}.`,
      href: `${base}/inventario?q=${encodeURIComponent(product.name)}`,
    })),
  ];
  const unreadIds = items.filter((item) => !readIds.has(item.id)).map((item) => item.id);
  const allRead = items.length > 0 && unreadIds.length === 0;

  const markAllRead = async () => {
    if (unreadIds.length === 0 || savingReads) return;
    setSavingReads(true);
    try {
      await api.post("admin/notifications", { json: { ids: unreadIds } });
      setReadIds((current) => new Set([...current, ...unreadIds]));
    } catch {
      toast.error("No se pudieron guardar las notificaciones como leídas.");
    } finally {
      setSavingReads(false);
    }
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_300px]">
      <AdminCard
        title="Notificaciones administrativas"
        action={
          <GhostButton className="px-3 py-1.5 text-[12px]" onClick={markAllRead} disabled={readsLoading || savingReads || !unreadIds.length}>
            <Check size={13} /> {allRead ? "Todo leído" : savingReads ? "Guardando…" : "Marcar todas como leídas"}
          </GhostButton>
        }
      >
        {canInventory && inventoryError ? (
          <p role="alert" className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-900 dark:bg-amber-950 dark:text-amber-100">
            No se pudo cargar el inventario; las alertas de stock pueden estar incompletas.
          </p>
        ) : null}
        <ul className="divide-y divide-[#eef0ec] dark:divide-[#304036]">
          {items.map((notification) => {
            const meta = TYPE_META[notification.type];
            const Icon = meta.icon;
            const isRead = readIds.has(notification.id);
            return (
              <li key={notification.id} className={isRead ? "opacity-55" : undefined}>
                <Link href={notification.href} className="flex items-center gap-3 rounded-xl px-2 py-3.5 transition-colors hover:bg-[#faf8f1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#78c895] dark:hover:bg-[#243229]">
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", meta.bg)}>
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold">{notification.title}</span>
                    <span className="block truncate text-[12.5px] text-text-secondary dark:text-muted-foreground">{notification.text}</span>
                  </span>
                  <ArrowRight size={15} className="shrink-0 text-text-muted dark:text-[#a4b0a7]" />
                </Link>
              </li>
            );
          })}
          {canOrders && ordersLoading ? <li className="px-2 py-4 text-[12.5px] text-text-secondary dark:text-muted-foreground">Cargando alertas de pedidos…</li> : null}
          {canInventory && inventoryLoading ? <li className="px-2 py-4 text-[12.5px] text-text-secondary dark:text-muted-foreground">Cargando alertas de inventario…</li> : null}
          {!inventoryLoading && !ordersLoading && items.length === 0 ? (
            <li className="px-2 py-4 text-[12.5px] text-text-secondary dark:text-muted-foreground">
              {!canOrders || !canInventory
                ? "Algunas alertas están ocultas por los permisos asignados."
                : inventoryError
                  ? "No hay pagos pendientes; no se pudo comprobar el stock."
                  : "No hay notificaciones pendientes."}
            </li>
          ) : null}
        </ul>
        <p className="mt-3 flex items-center gap-2 text-[12px] text-text-secondary dark:text-muted-foreground">
          <Bell size={13} /> Los avisos de pedidos e inventario dependen de los permisos asignados.
        </p>
      </AdminCard>

      <AdminCard title="Resumen">
        <ul className="space-y-2 text-[12.5px]">
          <li className="flex justify-between"><span><strong>Pagos pendientes</strong></span><span>{!canOrders || ordersLoading ? "—" : pendingPay.length}</span></li>
          <li className="flex justify-between"><span><strong>Pedidos activos</strong></span><span>{!canOrders || ordersLoading ? "—" : orders.filter((order) => order.status !== "entregado" && order.status !== "cancelado").length}</span></li>
          <li className="flex justify-between"><span><strong>Artículos con stock bajo</strong></span><span>{!canInventory || inventoryLoading || inventoryError ? "—" : lowStock.length}</span></li>
          <li className="flex justify-between"><span><strong>Sin leer</strong></span><span>{readsLoading ? "—" : unreadIds.length}</span></li>
        </ul>
      </AdminCard>
    </div>
  );
}
