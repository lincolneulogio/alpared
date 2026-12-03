"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, FileDown, Save } from "lucide-react";
import { toast } from "sonner";

import { formatPEN } from "@/components/cart/CartContext";
import { AdminCard, type AdminBase } from "@/components/admin";
import { OrderStatusSelect } from "@/components/admin/OrderStatusSelect";
import { downloadOrderPDF } from "@/components/admin/orderPdf";
import { StatusBadge, useAccount } from "@/components/cuenta";
import { orderMargin } from "@/lib/orders/margin";
import { AbastecimientoPedido } from "./AbastecimientoPedido";
import { ConciliarPagoTarjeta } from "./ConciliarPagoTarjeta";

export function PedidoDetailView({ base, orderId }: { base: AdminBase; orderId: string }) {
  const { getOrder, updateOrderNotes } = useAccount();
  const order = getOrder(orderId);
  const [notes, setNotes] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    setNotes(order?.internalNotes ?? "");
    setNotesSaved(false);
  }, [orderId, order?.internalNotes]);

  const saveNotes = async () => {
    if (!order) return;
    setSavingNotes(true);
    try {
      await updateOrderNotes(order.id, notes);
      setNotesSaved(true);
      toast.success("Observación guardada");
      window.setTimeout(() => setNotesSaved(false), 2000);
    } catch {
      toast.error("No se pudo guardar la observación");
    } finally {
      setSavingNotes(false);
    }
  };

  if (!order) {
    return (
      <AdminCard title="Pedido no encontrado">
        <p className="text-[13px] text-[#66736a] dark:text-gray-300">
          No existe este pedido.{" "}
          <Link href={`${base}/pedidos`} className="font-bold text-primary hover:underline">
            Volver a pedidos
          </Link>
        </p>
      </AdminCard>
    );
  }

  const margin = orderMargin(
    order.lines.map((line) => ({
      lineTotalCents: line.lineTotalCents,
      qty: line.qty,
      supplierUnitCostCents: line.supplierUnitCostCents ?? null,
    })),
    Math.round((order.discount ?? 0) * 100),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e8e3] pb-3 dark:border-border">
        <Link
          href={`${base}/pedidos`}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#e5e8e3] bg-white px-3 text-[12.5px] font-semibold text-[#475467] transition-colors hover:border-primary hover:text-primary dark:border-border dark:bg-card dark:text-muted-foreground dark:hover:border-ring dark:hover:text-[#a6d7b2]"
        >
          <ArrowLeft size={14} /> Volver a pedidos
        </Link>
        <button
          type="button"
          onClick={async () => {
            try {
              toast.info(order.sourcingStatus ? "Generando resumen del pedido..." : "Generando comprobante con código QR...");
              await downloadOrderPDF(order);
              toast.success(order.sourcingStatus ? "Resumen descargado" : "Comprobante descargado");
            } catch (error) {
              console.error(error);
              toast.error("Error al generar el PDF");
            }
          }}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#eef3ec] px-3.5 text-[12.5px] font-bold text-[#164b2d] transition-colors hover:bg-[#e2ebdf] dark:bg-[#1b3427] dark:text-[#a6d7b2] dark:hover:bg-[#254432]"
        >
          <FileDown size={15} /> {order.sourcingStatus ? "Descargar resumen (PDF)" : "Imprimir comprobante (PDF)"}
        </button>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-5">
          <AdminCard title={`Pedido ${order.number} · ${order.dateLabel}`}>
            <ul className="space-y-4">
              {order.lines.map((line) => (
                <li key={line.productId} className="flex items-center gap-3">
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                    <Image src={line.imageSrc} alt="" fill sizes="56px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold">{line.productName}</span>
                    <span className="text-[12px] text-[#66736a] dark:text-gray-300">Cant.: {line.qty}</span>
                  </span>
                  <span className="text-[13px] font-bold">{formatPEN(line.lineTotalCents / 100)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-[#eef0ec] pt-3 text-[13px] dark:border-border">
              <div className="flex justify-between"><dt className="text-[#66736a] dark:text-gray-300">Subtotal</dt><dd className="font-semibold">{formatPEN(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-[#66736a] dark:text-gray-300">Envío</dt><dd className="font-semibold">{order.shipping === 0 ? "Gratis" : formatPEN(order.shipping)}</dd></div>
              <div className="flex justify-between rounded-lg bg-[#faf8f1] px-3 py-2.5 font-bold text-[#17251c] dark:bg-muted dark:text-foreground"><dt>Total</dt><dd className="text-[14px]">{formatPEN(order.total)}</dd></div>
            </dl>
            <dl className="mt-3 space-y-1 border-t border-dashed border-[#e5e8e3] pt-3 text-[13px] dark:border-border" aria-label="Margen del pedido">
              <div className="flex justify-between">
                <dt className="text-[#66736a] dark:text-gray-300">Costo del proveedor</dt>
                <dd className="font-semibold">
                  {margin.missingCostLines === order.lines.length ? "No registrado" : formatPEN(margin.costCents / 100)}
                </dd>
              </div>
              <div className="flex justify-between font-bold">
                <dt>Margen</dt>
                <dd className={margin.marginCents !== null && margin.marginCents < 0 ? "text-red-600 dark:text-red-300" : "text-primary dark:text-[#a6d7b2]"}>
                  {margin.marginCents === null
                    ? "—"
                    : `${formatPEN(margin.marginCents / 100)}${margin.marginRate === null ? "" : ` (${margin.marginRate}%)`}`}
                </dd>
              </div>
              {margin.missingCostLines > 0 ? (
                <p className="text-[12px] text-[#66736a] dark:text-gray-300">
                  Registra el costo del proveedor de {margin.missingCostLines === 1 ? "1 línea" : `${margin.missingCostLines} líneas`} en Abastecimiento para ver el margen.
                </p>
              ) : null}
            </dl>
          </AdminCard>

          <AbastecimientoPedido orderId={orderId} base={base} />

          <AdminCard title="Observaciones internas">
            <textarea rows={3} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. Cliente pidió entrega por la mañana..." className="w-full resize-none rounded-lg border border-[#e5e8e3] bg-white px-3 py-2.5 text-[13px] focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:placeholder:text-muted-foreground dark:focus:border-ring" />
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-[12px] text-[#66736a] dark:text-gray-300">Solo visibles para el equipo.</p>
              <button
                type="button"
                onClick={() => void saveNotes()}
                disabled={savingNotes}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[12.5px] font-bold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
              >
                <Save size={13} />
                {savingNotes ? "Guardando…" : notesSaved ? "¡Guardada!" : "Guardar nota"}
              </button>
            </div>
          </AdminCard>
        </div>

        <div className="space-y-5">
          <AdminCard title="Estado del pedido">
            <p><StatusBadge status={order.status} /></p>
            <div className="mt-3">
              <p className="text-[12px] font-bold">Cambiar estado</p>
              <div className="mt-1.5">
                <OrderStatusSelect order={order} base={base} fullWidth />
              </div>
            </div>
          </AdminCard>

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
        </div>
      </div>
    </div>
  );
}
