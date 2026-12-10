"use client";

import Link from "next/link";
import { ArrowLeft, FileDown } from "lucide-react";
import { toast } from "sonner";

import { AdminCard } from "@/components/admin";
import { OrderStatusSelect } from "@/components/admin/OrderStatusSelect";
import { downloadOrderPDF } from "@/components/admin/orderPdf";
import { StatusBadge } from "@/components/cuenta";
import { adminHref } from "@/lib/admin/navigation";
import type { AccountOrder } from "@/lib/store/account-store";
import { AbastecimientoPedido } from "./AbastecimientoPedido";
import { CustomerCard } from "./orders/detalle/CustomerCard";
import { CustomerPaymentsCard } from "./orders/detalle/CustomerPaymentsCard";
import { OrderStageCard } from "./orders/detalle/OrderStageCard";
import { InternalNotesCard } from "./orders/detalle/InternalNotesCard";
import { OrderSummaryCard } from "./orders/detalle/OrderSummaryCard";
import { useAdminOrder } from "./orders/useAdminOrders";

async function handleDownloadPdf(order: AccountOrder): Promise<void> {
  try {
    toast.info(order.sourcingStatus ? "Generando resumen del pedido..." : "Generando comprobante con código QR...");
    await downloadOrderPDF(order);
    toast.success(order.sourcingStatus ? "Resumen descargado" : "Comprobante descargado");
  } catch (error) {
    console.error(error);
    toast.error("Error al generar el PDF");
  }
}

export function PedidoDetailView({ orderId }: { orderId: string }) {
  const { order, isLoading } = useAdminOrder(orderId);

  if (isLoading) {
    return <AdminCard title="Pedido"><p className="text-[13px] text-[#66736a] dark:text-gray-300">Cargando pedido…</p></AdminCard>;
  }

  if (!order) {
    return (
      <AdminCard title="Pedido no encontrado">
        <p className="text-[13px] text-[#66736a] dark:text-gray-300">
          No existe este pedido.{" "}
          <Link href={adminHref("/pedidos")} className="font-bold text-primary hover:underline">
            Volver a pedidos
          </Link>
        </p>
      </AdminCard>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e8e3] pb-3 dark:border-border">
        <Link
          href={adminHref("/pedidos")}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#e5e8e3] bg-white px-3 text-[12.5px] font-semibold text-[#475467] transition-colors hover:border-primary hover:text-primary dark:border-border dark:bg-card dark:text-muted-foreground dark:hover:border-ring dark:hover:text-[#a6d7b2]"
        >
          <ArrowLeft size={14} /> Volver a pedidos
        </Link>
        <button
          type="button"
          onClick={() => void handleDownloadPdf(order)}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#eef3ec] px-3.5 text-[12.5px] font-bold text-[#164b2d] transition-colors hover:bg-[#e2ebdf] dark:bg-[#1b3427] dark:text-[#a6d7b2] dark:hover:bg-[#254432]"
        >
          <FileDown size={15} /> {order.sourcingStatus ? "Descargar resumen (PDF)" : "Imprimir comprobante (PDF)"}
        </button>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <OrderSummaryCard order={order} />
          <AbastecimientoPedido orderId={orderId} />
          <InternalNotesCard order={order} />
        </div>

        <div className="space-y-5">
          <OrderStageCard order={order} />
          <CustomerPaymentsCard order={order} />
          <AdminCard title="Estado del pedido">
            <p><StatusBadge status={order.status} /></p>
            <div className="mt-3">
              <p className="text-[12px] font-bold">Cambiar estado</p>
              <div className="mt-1.5">
                <OrderStatusSelect order={order} fullWidth />
              </div>
            </div>
          </AdminCard>

          <CustomerCard order={order} />
        </div>
      </div>
    </div>
  );
}
