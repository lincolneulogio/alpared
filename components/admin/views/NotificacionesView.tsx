"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Check } from "lucide-react";
import { toast } from "sonner";
import { AdminCard, GhostButton, useAdminPermission } from "@/components/admin";
import { TYPE_META } from "@/components/cuenta";
import { ORDER_PAGE_SIZE_MAX } from "@/lib/admin/orders/list-query";
import { useAdminOrderPage, useAdminOrderSummary } from "./orders/useAdminOrders";
import { cn } from "@/lib/utils";
import { adminHref } from "@/lib/admin/navigation";
import { api } from "@/lib/http";
import { PIPELINE_STAGES, pipelineStage, type PipelineStage } from "@/lib/orders/pipeline";

/** Etapas que requieren una acción del equipo. */
const ACTIONABLE_STAGES: readonly PipelineStage[] = ["por-confirmar", "adelanto-por-verificar", "anticipo-productor", "en-transporte", "saldo-productor"];
const STAGE_BY_ID = new Map(PIPELINE_STAGES.map((stage) => [stage.id, stage]));

interface NotificationItem {
  id: string;
  type: "pedidos" | "sistema";
  title: string;
  text: string;
  href: string;
}

export function NotificacionesAdminView() {
  const canOrders = useAdminPermission("orders.view");
  // Los pedidos accionables más recientes; el resumen trae los totales exactos por etapa.
  const { orders, isLoading: listLoading } = useAdminOrderPage(
    { stages: ACTIONABLE_STAGES, scope: "orders", pageSize: ORDER_PAGE_SIZE_MAX },
    { enabled: canOrders },
  );
  const { summary, isLoading: summaryLoading } = useAdminOrderSummary(canOrders);
  const ordersLoading = listLoading || summaryLoading;
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [readsLoading, setReadsLoading] = useState(true);
  const [savingReads, setSavingReads] = useState(false);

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

  const actionable = canOrders
    ? orders.map((order) => ({ order, stage: pipelineStage(order) })).filter(({ stage }) => ACTIONABLE_STAGES.includes(stage))
    : [];
  const items: NotificationItem[] = actionable.map(({ order, stage }) => {
    const meta = STAGE_BY_ID.get(stage);
    return {
      // La etapa forma parte del id: al avanzar, el aviso vuelve a quedar sin leer.
      id: `${stage}-${order.id}`,
      type: stage === "por-confirmar" ? "pedidos" as const : "sistema" as const,
      title: `${meta?.label ?? stage} · ${order.number}`,
      text: `${order.buyerName} · ${meta?.action ?? ""}`,
      href: `${adminHref("/pedidos")}/${order.id}`,
    };
  });
  const countStage = (stage: PipelineStage) => summary?.byStage[stage] ?? 0;
  const activeOrders = summary ? summary.total - summary.byStatus.entregado - summary.byStatus.cancelado : 0;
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
          {!ordersLoading && items.length === 0 ? (
            <li className="px-2 py-4 text-[12.5px] text-text-secondary dark:text-muted-foreground">
              {canOrders ? "No hay operaciones pendientes." : "Las alertas de pedidos están ocultas por los permisos asignados."}
            </li>
          ) : null}
        </ul>
        <p className="mt-3 flex items-center gap-2 text-[12px] text-text-secondary dark:text-muted-foreground">
          <Bell size={13} /> Cada aviso corresponde a una etapa del pedido que requiere una acción del equipo.
        </p>
      </AdminCard>

      <AdminCard title="Resumen">
        <ul className="space-y-2 text-[12.5px]">
          <li className="flex justify-between"><span><strong>Por confirmar disponibilidad</strong></span><span>{!canOrders || ordersLoading ? "—" : countStage("por-confirmar")}</span></li>
          <li className="flex justify-between"><span><strong>Adelantos por verificar</strong></span><span>{!canOrders || ordersLoading ? "—" : countStage("adelanto-por-verificar")}</span></li>
          <li className="flex justify-between"><span><strong>Pagos a productores</strong></span><span>{!canOrders || ordersLoading ? "—" : countStage("anticipo-productor") + countStage("saldo-productor")}</span></li>
          <li className="flex justify-between"><span><strong>Saldos por cobrar</strong></span><span>{!canOrders || ordersLoading ? "—" : countStage("en-transporte")}</span></li>
          <li className="flex justify-between"><span><strong>Pedidos activos</strong></span><span>{!canOrders || ordersLoading ? "—" : activeOrders}</span></li>
          <li className="flex justify-between"><span><strong>Sin leer</strong></span><span>{readsLoading ? "—" : unreadIds.length}</span></li>
        </ul>
      </AdminCard>
    </div>
  );
}
