"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";

import { readApiError } from "@/lib/http";
import { ORDER_STATUS_META } from "@/components/cuenta/data";
import type { AdminBase } from "@/components/admin";
import { useAdmin } from "@/components/admin";
import { useAccount } from "@/components/cuenta";
import type { AccountOrder } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";

const ORDER_STATUSES: AccountOrder["status"][] = [
  "pendiente",
  "confirmado",
  "preparando",
  "en-camino",
  "entregado",
  "cancelado",
];

const FULFILLMENT_STATUSES: ReadonlySet<AccountOrder["status"]> = new Set([
  "confirmado",
  "preparando",
  "en-camino",
  "entregado",
]);

type OrderStatusInfo = Pick<AccountOrder, "id" | "number" | "status" | "paymentStatus">;

interface OrderStatusSelectProps {
  order: OrderStatusInfo;
  base: AdminBase;
  fullWidth?: boolean;
}

/**
 * Reglas espejo del PUT /api/admin/orders: no se puede avanzar el fulfillment
 * sin pago confirmado, ni devolver a pendiente un pedido ya cobrado.
 */
function blockedReason(order: OrderStatusInfo, next: AccountOrder["status"]): string | null {
  if (next === order.status) return null;
  if (FULFILLMENT_STATUSES.has(next) && order.paymentStatus !== "confirmado") {
    return "Confirma el pago en Pagos antes de avanzar el pedido.";
  }
  if (next === "pendiente" && order.paymentStatus === "confirmado") {
    return "Revierte el pago en Pagos antes de marcar el pedido como pendiente.";
  }
  return null;
}

export function OrderStatusSelect({ order, base, fullWidth = false }: OrderStatusSelectProps) {
  const { updateOrderStatus } = useAccount();
  const { log } = useAdmin();
  const [saving, setSaving] = useState(false);
  const needsPayment = order.paymentStatus !== "confirmado";

  const handleChange = (nextStatus: AccountOrder["status"]) => {
    if (nextStatus === order.status || saving) return;
    const blocked = blockedReason(order, nextStatus);
    if (blocked) {
      toast.error(blocked);
      return;
    }
    setSaving(true);
    void updateOrderStatus(order.id, nextStatus)
      .then(() => {
        log(`Cambió el pedido #${order.number} a ${ORDER_STATUS_META[nextStatus].label}`, "Pedidos");
        toast.success(`Pedido ${order.number} actualizado`);
      })
      .catch((error: unknown) => {
        void readApiError(error, "No se pudo actualizar el pedido").then((message) => toast.error(message));
      })
      .finally(() => setSaving(false));
  };

  return (
    <span className={cn("inline-block", fullWidth && "block w-full")}>
      <span className={cn("relative inline-block", fullWidth && "block w-full")}>
        <select
          value={order.status}
          disabled={saving}
          onChange={(e) => handleChange(e.target.value as AccountOrder["status"])}
          aria-label={`Cambiar estado del pedido ${order.number}`}
          title={needsPayment ? "Este pedido aún no tiene el pago confirmado" : undefined}
          className={cn(
            "appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] py-1.5 pr-8 pl-2.5 text-[12px] font-semibold focus:border-primary focus:outline-none disabled:cursor-wait disabled:opacity-60 dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]",
            fullWidth && "w-full px-3 py-2.5 pr-9 text-[13px]",
          )}
        >
          {ORDER_STATUSES.map((s) => {
            const blocked = blockedReason(order, s);
            const label = blocked ? `${ORDER_STATUS_META[s].label} (requiere pago)` : ORDER_STATUS_META[s].label;
            return (
              <option key={s} value={s} disabled={blocked !== null}>
                {label}
              </option>
            );
          })}
        </select>
        <ChevronDown
          size={fullWidth ? 14 : 13}
          className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[#66736a] dark:text-gray-300"
        />
      </span>
      {needsPayment ? (
        <span className="mt-1 block text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          Pago pendiente.{" "}
          <Link href={`${base}/pagos`} className="underline hover:no-underline">
            Confirmar pago
          </Link>
        </span>
      ) : null}
    </span>
  );
}
