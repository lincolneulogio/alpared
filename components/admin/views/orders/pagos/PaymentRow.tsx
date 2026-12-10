import { adminInput } from "@/components/admin";
import { formatPEN } from "@/components/cart/CartContext";
import type { AccountOrder } from "@/lib/store/account-store";
import { isClosedOrder } from "@/lib/orders/order-rules";
import { cn } from "@/lib/utils";
import { PAY_LABEL, PAY_PILL } from "./paymentMeta";
import { PaymentReceiptLink } from "./PaymentReceiptLink";

interface PaymentRowProps {
  order: AccountOrder;
  reference: string;
  busy: boolean;
  onReferenceChange: (value: string) => void;
  onSaveReference: () => void;
  onConfirm: () => void;
  onRefund: () => void;
  onReject: () => void;
}

const CLOSED_HINT = "Pedido entregado: solo se permite reembolsar el pago.";

export function PaymentRow({ order, reference, busy, onReferenceChange, onSaveReference, onConfirm, onRefund, onReject }: PaymentRowProps) {
  const closed = isClosedOrder(order);
  const referenceLocked = closed || order.paymentStatus === "confirmado";
  return (
    <tr>
      <td className="px-3 py-3 font-bold whitespace-nowrap">#{order.number}</td>
      <td className="px-3 py-3">{order.buyerName}</td>
      <td className="px-3 py-3 capitalize">{order.payment}</td>
      <td className="px-3 py-3 whitespace-nowrap">
        <span className="font-bold">{formatPEN(order.deposit ?? order.total)}</span>
        <span className="block text-[10.5px] text-[#66736a] dark:text-gray-400">
          {order.deposit == null ? "Pago total" : `Adelanto 50 % de ${formatPEN(order.total)}`}
        </span>
        {order.deposit != null ? (
          <span className="block text-[10.5px] text-[#66736a] dark:text-gray-400">
            Saldo {order.balanceStatus === "confirmado" ? "cobrado" : "contra entrega"}
          </span>
        ) : null}
      </td>
      <td className="px-3 py-3">
        <input
          value={reference}
          onChange={(event) => onReferenceChange(event.target.value)}
          aria-label={`Referencia de pago del pedido ${order.number}`}
          placeholder="Sin referencia"
          maxLength={120}
          disabled={referenceLocked}
          title={referenceLocked ? "La referencia de un pago confirmado no se puede modificar." : undefined}
          className={`${adminInput} min-w-40 py-1.5`}
        />
        {order.hasPaymentReceipt ? <PaymentReceiptLink orderId={order.id} className="mt-1 block text-[11px]" /> : null}
      </td>
      <td className="px-3 py-3">
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap", PAY_PILL[order.paymentStatus])}>
          {PAY_LABEL[order.paymentStatus]}
        </span>
        {order.paidAt ? <p className="mt-1 text-[10px] text-[#66736a] dark:text-gray-400">{new Date(order.paidAt).toLocaleDateString("es-PE")}</p> : null}
      </td>
      <td className="max-w-44 px-3 py-3 text-red-600 dark:text-red-300">{order.paymentRejectReason ?? "—"}</td>
      <td className="px-3 py-3">
        <span className="flex justify-end gap-1.5">
          <button
            type="button"
            disabled={busy || referenceLocked || reference.trim() === (order.paymentReference ?? "")}
            onClick={onSaveReference}
            className="rounded-md border border-[#d8ded8] px-2.5 py-1.5 text-[11px] font-bold transition-colors hover:bg-[#f5f7f4] disabled:opacity-50 dark:border-border dark:hover:bg-muted"
          >
            Guardar referencia
          </button>
          <button type="button" disabled={busy || closed} title={closed ? CLOSED_HINT : undefined} onClick={onConfirm} className="rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-50">
            Confirmar
          </button>
          <button type="button" disabled={busy || order.paymentStatus !== "confirmado"} onClick={onRefund} className="rounded-md border border-purple-200 px-2.5 py-1.5 text-[11px] font-bold text-purple-700 transition-colors hover:bg-purple-50 disabled:opacity-50 dark:border-purple-800 dark:text-purple-300 dark:hover:bg-purple-950/40">
            Reembolsar
          </button>
          <button type="button" disabled={busy || closed} title={closed ? CLOSED_HINT : undefined} onClick={onReject} className="rounded-md border border-red-200 px-2.5 py-1.5 text-[11px] font-bold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/40">
            Rechazar
          </button>
        </span>
      </td>
    </tr>
  );
}
