"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import { useQueryState, parseAsString, parseAsStringEnum } from "nuqs";
import { formatPEN } from "@/components/cart/CartContext";
import { toast } from "sonner";

import { readApiError } from "@/lib/http";
import {
  AdminCard,
  AdminModal,
  AdminSearch,
  GhostButton,
  PrimaryButton,
  adminInput,
  type AdminBase,
} from "@/components/admin";
import { downloadExcel } from "@/components/admin/excel";
import { useAccount } from "@/components/cuenta";
import type { AccountOrder } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";

type PayFilter = "todos" | AccountOrder["paymentStatus"];

const PAY_LABEL: Record<PayFilter, string> = {
  todos: "Todos",
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
  reembolso: "Reembolso",
};

export function PagosView({ base }: { base: AdminBase }) {
  void base;
  const { orders, updateOrderPayment } = useAccount();

  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [filter, setFilter] = useQueryState(
    "estado",
    parseAsStringEnum<PayFilter>(["todos", "pendiente", "confirmado", "rechazado", "reembolso"]).withDefault("todos")
  );
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [referenceDrafts, setReferenceDrafts] = useState<Record<string, string>>({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      orders.filter((order) => {
        if (filter !== "todos" && order.paymentStatus !== filter) return false;
        const q = query.trim().toLowerCase();
        return !q || `${order.number} ${order.id} ${order.buyerName}`.toLowerCase().includes(q.replace("#", ""));
      }),
    [orders, query, filter]
  );

  const savePayment = async (
    orderId: string,
    status: AccountOrder["paymentStatus"],
    reason?: string,
    saveReference = false,
  ) => {
    const reference = referenceDrafts[orderId]?.trim();
    setSavingOrderId(orderId);
    try {
      await updateOrderPayment(orderId, {
        ...(!saveReference ? { status } : {}),
        ...(saveReference ? { reference: reference ?? "" } : reference ? { reference } : {}),
        ...(reason ? { rejectReason: reason } : {}),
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

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_200px_auto]">
        <AdminSearch value={query} onChange={setQuery} placeholder="Buscar por pedido o cliente..." />
        <span className="relative">
          <select value={filter} onChange={(e) => setFilter(e.target.value as PayFilter)} aria-label="Filtrar pagos" className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 pr-9 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]">
            {(Object.keys(PAY_LABEL) as PayFilter[]).map((key) => (
              <option key={key} value={key}>{PAY_LABEL[key]}</option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
        </span>
        <GhostButton
          className="px-3 py-2 text-[12px]"
          onClick={() => downloadExcel("pagos", ["Pedido", "Cliente", "Método", "Monto", "Referencia", "Estado"], rows.map((order) => [`#${order.number}`, order.buyerName, order.payment, order.total, order.paymentReference ?? "", order.paymentStatus]))}
        >
          <Download size={13} /> Exportar
        </GhostButton>
      </div>

      <AdminCard title={`Pagos (${rows.length})`}>
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800 dark:bg-amber-400/10 dark:text-amber-200">
          La revisión y confirmación de pagos es manual. Guardar una referencia no confirma el pago.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-[12.5px]">
            <thead>
              <tr className="text-[#66736a] dark:text-gray-300">
                {["Pedido", "Cliente", "Método", "Monto", "Referencia de operación", "Estado", "Motivo", "Acciones"].map((heading, index) => (
                  <th key={heading} scope="col" className={cn("bg-[#faf8f1] px-3 py-2.5 font-semibold whitespace-nowrap dark:bg-muted", index === 0 && "first:rounded-l-lg", index === 7 && "last:rounded-r-lg text-right")}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
              {rows.map((order) => {
                const busy = savingOrderId === order.id;
                const reference = referenceDrafts[order.id] ?? order.paymentReference ?? "";
                return (
                  <tr key={order.id}>
                    <td className="px-3 py-3 font-bold whitespace-nowrap">#{order.number}</td>
                    <td className="px-3 py-3">{order.buyerName}</td>
                    <td className="px-3 py-3 capitalize">{order.payment}</td>
                    <td className="px-3 py-3 font-bold whitespace-nowrap">{formatPEN(order.total)}</td>
                    <td className="px-3 py-3">
                      <input
                        value={reference}
                        onChange={(event) => setReferenceDrafts((drafts) => ({ ...drafts, [order.id]: event.target.value }))}
                        aria-label={`Referencia de pago del pedido ${order.number}`}
                        placeholder="Sin referencia"
                        maxLength={120}
                        className={`${adminInput} min-w-40 py-1.5`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap",
                        order.paymentStatus === "confirmado" && "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:bg-green-400/10 dark:text-green-300",
                        order.paymentStatus === "pendiente" && "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
                        order.paymentStatus === "rechazado" && "bg-red-50 text-red-600 dark:bg-red-400/10 dark:text-red-300",
                        order.paymentStatus === "reembolso" && "bg-purple-500/10 text-purple-700 dark:bg-purple-400/10 dark:text-purple-300")}>
                        {PAY_LABEL[order.paymentStatus]}
                      </span>
                      {order.paidAt ? <p className="mt-1 text-[10px] text-[#66736a] dark:text-gray-400">{new Date(order.paidAt).toLocaleDateString("es-PE")}</p> : null}
                    </td>
                    <td className="max-w-44 px-3 py-3 text-red-600 dark:text-red-300">{order.paymentRejectReason ?? "—"}</td>
                    <td className="px-3 py-3">
                      <span className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={busy || reference.trim() === (order.paymentReference ?? "")}
                          onClick={() => void savePayment(order.id, order.paymentStatus, undefined, true)}
                          className="rounded-md border border-[#d8ded8] px-2.5 py-1.5 text-[11px] font-bold transition-colors hover:bg-[#f5f7f4] disabled:opacity-50 dark:border-border dark:hover:bg-muted"
                        >
                          Guardar referencia
                        </button>
                        <button type="button" disabled={busy} onClick={() => void savePayment(order.id, "confirmado")} className="rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-50">
                          Confirmar
                        </button>
                        <button type="button" disabled={busy || order.paymentStatus !== "confirmado"} onClick={() => void savePayment(order.id, "reembolso")} className="rounded-md border border-purple-200 px-2.5 py-1.5 text-[11px] font-bold text-purple-700 transition-colors hover:bg-purple-50 disabled:opacity-50 dark:border-purple-800 dark:text-purple-300 dark:hover:bg-purple-950/40">
                          Reembolsar
                        </button>
                        <button type="button" disabled={busy} onClick={() => { setRejectId(order.id); setRejectReason(""); }} className="rounded-md border border-red-200 px-2.5 py-1.5 text-[11px] font-bold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/40">
                          Rechazar
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {rejectId ? (
        <AdminModal title="Rechazar pago" onClose={() => setRejectId(null)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void savePayment(rejectId, "rechazado", rejectReason.trim() || "Pago no validado").then((saved) => {
                if (saved) setRejectId(null);
              });
            }}
            className="space-y-3"
          >
            <label className="block text-[12.5px] font-bold">
              Motivo del rechazo *
              <textarea required maxLength={500} rows={3} value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} placeholder="Ej. El monto recibido no coincide con el pedido" className={`${adminInput} mt-1.5 resize-none`} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <GhostButton onClick={() => setRejectId(null)}>Cancelar</GhostButton>
              <PrimaryButton type="submit" disabled={savingOrderId === rejectId} className="bg-red-600 hover:bg-red-700">Rechazar pago</PrimaryButton>
            </div>
          </form>
        </AdminModal>
      ) : null}
    </div>
  );
}
