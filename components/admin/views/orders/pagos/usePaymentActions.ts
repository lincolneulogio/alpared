"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAdminOrderActions } from "../useAdminOrders";
import { readApiError } from "@/lib/http";
import type { AccountOrder } from "@/lib/store/account-store";
import { PAY_LABEL } from "./paymentMeta";

export function usePaymentActions() {
  const { updateOrderPayment } = useAdminOrderActions();
  const [referenceDrafts, setReferenceDrafts] = useState<Record<string, string>>({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  const setReferenceDraft = (orderId: string, value: string) =>
    setReferenceDrafts((drafts) => ({ ...drafts, [orderId]: value }));

  const savePayment = async (
    orderId: string,
    status: AccountOrder["paymentStatus"],
    reason?: string,
    saveReference = false,
    acknowledgeSupplierPayments = false,
  ): Promise<boolean> => {
    const reference = referenceDrafts[orderId]?.trim();
    setSavingOrderId(orderId);
    try {
      await updateOrderPayment(orderId, {
        ...(!saveReference ? { status } : {}),
        ...(saveReference ? { reference: reference ?? "" } : reference ? { reference } : {}),
        ...(reason ? (status === "reembolso" ? { refundReason: reason } : { rejectReason: reason }) : {}),
        ...(acknowledgeSupplierPayments ? { acknowledgeSupplierPayments } : {}),
      });
      toast.success(saveReference ? "Referencia de pago guardada" : `Pago del pedido ${orderId} actualizado: ${PAY_LABEL[status]}`);
      return true;
    } catch (error) {
      toast.error(await readApiError(error, "No se pudo actualizar el pago"));
      return false;
    } finally {
      setSavingOrderId(null);
    }
  };

  return { referenceDrafts, savingOrderId, setReferenceDraft, savePayment };
}
