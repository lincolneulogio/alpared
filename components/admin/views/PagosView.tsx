"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useQueryState, parseAsString, parseAsStringEnum } from "nuqs";

import { AdminCard, AdminSearch, GhostButton } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import { supplierPaidCents } from "@/lib/orders/payment-plan";
import type { AccountOrder } from "@/lib/store/account-store";
import { downloadExcel } from "@/components/admin/excel";
import { cn } from "@/lib/utils";
import { FilterSelect } from "./orders/FilterSelect";
import { PAY_FILTERS, PAY_LABEL, type PayFilter } from "./orders/pagos/paymentMeta";
import { PaymentRow } from "./orders/pagos/PaymentRow";
import { PaymentReasonModal, type PaymentReasonKind } from "./orders/pagos/PaymentReasonModal";
import { usePaymentActions } from "./orders/pagos/usePaymentActions";

const HEADINGS = ["Pedido", "Cliente", "Método", "Monto", "Referencia de operación", "Estado", "Motivo", "Acciones"];

export function PagosView() {
  const { orders, referenceDrafts, savingOrderId, setReferenceDraft, savePayment } = usePaymentActions();

  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [filter, setFilter] = useQueryState("estado", parseAsStringEnum<PayFilter>(PAY_FILTERS).withDefault("todos"));
  const [reasonRequest, setReasonRequest] = useState<{ orderId: string; kind: PaymentReasonKind; supplierPaidCents: number } | null>(null);

  const requestRefund = (order: AccountOrder) => {
    const paidCents = supplierPaidCents(order.lines.map((line) => ({
      supplierUnitCostCents: line.supplierUnitCostCents ?? null,
      quantity: line.qty,
      supplierPurchasedAt: line.supplierPurchasedAt ?? null,
      supplierBalancePaidAt: line.supplierBalancePaidAt ?? null,
    })), order.deposit != null);
    setReasonRequest({ orderId: order.id, kind: "reembolso", supplierPaidCents: paidCents });
  };

  const rows = useMemo(
    () =>
      orders.filter((order) => {
        if (filter !== "todos" && order.paymentStatus !== filter) return false;
        const q = query.trim().toLowerCase();
        return !q || `${order.number} ${order.id} ${order.buyerName}`.toLowerCase().includes(q.replace("#", ""));
      }),
    [orders, query, filter]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_200px_auto]">
        <AdminSearch value={query} onChange={setQuery} placeholder="Buscar por pedido o cliente..." />
        <FilterSelect label="Filtrar pagos" value={filter} onChange={(value) => void setFilter(value)} options={PAY_LABEL} />
        <GhostButton
          className="px-3 py-2 text-[12px]"
          onClick={() => downloadExcel("pagos", ["Pedido", "Cliente", "Método", "Monto", "Referencia", "Estado"], rows.map((order) => [`#${order.number}`, order.buyerName, order.payment, order.deposit ?? order.total, order.paymentReference ?? "", order.paymentStatus]))}
        >
          <Download size={13} /> Exportar
        </GhostButton>
      </div>

      <AdminCard title={`Pagos (${rows.length})`}>
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">
          Aquí se verifica el adelanto del 50 % (o el pago total en pedidos antiguos). El saldo contra entrega se registra en el detalle del pedido. Guardar una referencia no confirma el pago.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-[12.5px]">
            <thead>
              <tr className="text-[#66736a] dark:text-gray-300">
                {HEADINGS.map((heading, index) => (
                  <th key={heading} scope="col" className={cn("bg-[#faf8f1] px-3 py-2.5 font-semibold whitespace-nowrap dark:bg-muted", index === 0 && "first:rounded-l-lg", index === 7 && "last:rounded-r-lg text-right")}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
              {rows.map((order) => (
                <PaymentRow
                  key={order.id}
                  order={order}
                  reference={referenceDrafts[order.id] ?? order.paymentReference ?? ""}
                  busy={savingOrderId === order.id}
                  onReferenceChange={(value) => setReferenceDraft(order.id, value)}
                  onSaveReference={() => void savePayment(order.id, order.paymentStatus, undefined, true)}
                  onConfirm={() => void savePayment(order.id, "confirmado")}
                  onRefund={() => requestRefund(order)}
                  onReject={() => setReasonRequest({ orderId: order.id, kind: "rechazado", supplierPaidCents: 0 })}
                />
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {reasonRequest ? (
        <PaymentReasonModal
          key={`${reasonRequest.kind}-${reasonRequest.orderId}`}
          kind={reasonRequest.kind}
          busy={savingOrderId === reasonRequest.orderId}
          notice={reasonRequest.supplierPaidCents > 0
            ? `Ya pagaste ${formatPEN(reasonRequest.supplierPaidCents / 100)} a productores por este pedido. Si reembolsas al cliente, AlpaRed asume ese importe.`
            : undefined}
          onClose={() => setReasonRequest(null)}
          onSubmit={(reason) => {
            const { orderId, kind, supplierPaidCents: paid } = reasonRequest;
            void savePayment(orderId, kind, reason, false, paid > 0).then((saved) => {
              if (saved) setReasonRequest(null);
            });
          }}
        />
      ) : null}
    </div>
  );
}
