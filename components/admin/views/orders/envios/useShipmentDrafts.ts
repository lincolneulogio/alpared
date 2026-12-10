"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAdmin } from "@/components/admin";
import { useAdminOrderActions } from "../useAdminOrders";
import type { AccountOrder } from "@/lib/store/account-store";
import { STATUS_META, draftFor, type ShipmentDraft } from "./shipmentMeta";

export function useShipmentDrafts(orders: AccountOrder[]) {
  const { updateOrderShipment } = useAdminOrderActions();
  const { log } = useAdmin();
  const [form, setForm] = useState<Record<string, ShipmentDraft>>({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  const patchDraft = (order: AccountOrder, patch: Partial<ShipmentDraft>) => {
    setForm((current) => ({ ...current, [order.id]: { ...draftFor(order, current), ...patch } }));
  };

  const save = async (orderId: string, notify = false) => {
    const order = orders.find((item) => item.id === orderId);
    if (!order) return;
    const draft = draftFor(order, form);
    setSavingOrderId(orderId);
    try {
      await updateOrderShipment(orderId, {
        carrier: draft.carrier,
        tracking: draft.tracking,
        status: draft.state,
      }, notify);
      log(`Actualizó el envío del pedido ${order.number} (${STATUS_META[draft.state].label})`, "Envíos");
      toast.success(notify
        ? "Envío guardado y notificación registrada"
        : `Envío del pedido ${order.number} guardado`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo actualizar el envío");
    } finally {
      setSavingOrderId(null);
    }
  };

  return { form, savingOrderId, patchDraft, save };
}
