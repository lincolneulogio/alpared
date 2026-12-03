import { AdminCard } from "@/components/admin";
import type { AccountOrder } from "@/lib/store/account-store";
import { ConciliarPagoTarjeta } from "@/components/admin/views/ConciliarPagoTarjeta";

export function CustomerCard({ order }: { order: AccountOrder }) {
  return (
    <AdminCard title="Cliente y entrega">
      {order.cardAttemptStatus ? <p role="alert" className="mb-2 rounded bg-amber-50 p-2 text-sm text-amber-900">Cobro con tarjeta en {order.cardAttemptStatus}. Concílialo con Culqi antes de realizar cualquier operación.</p> : null}
      {order.cardAttemptStatus ? <ConciliarPagoTarjeta orderId={order.id} /> : null}
      <p className="text-[12.5px] font-bold">{order.buyerName}</p>
      <p className="text-[12px] text-[#66736a] dark:text-gray-300">{order.buyerPhone}</p>
      <p className="mt-1.5 text-[12px] leading-relaxed text-[#66736a] dark:text-gray-300">{order.address}</p>
      <p className="mt-1.5 text-[12px] text-[#66736a] dark:text-gray-300">
        <strong>Pago:</strong> <span className="capitalize">{order.payment}</span> · <strong>Estado:</strong> {order.paymentStatus}
        {order.paymentReference ? ` · Referencia ${order.paymentReference}` : ""}
      </p>
      {order.paymentRejectReason ? <p className="mt-1 text-[12px] text-red-600 dark:text-red-300">Motivo: {order.paymentRejectReason}</p> : null}
      <p className="mt-1.5 text-[12px] text-[#66736a] dark:text-gray-300">
        <strong>Envío:</strong> {order.shipmentStatus} · <strong>Transportista:</strong> {order.shipmentCarrier || "Por coordinar"}
        {order.shipmentTracking ? ` · Guía ${order.shipmentTracking}` : ""}
      </p>
    </AdminCard>
  );
}
