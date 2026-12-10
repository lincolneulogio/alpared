"use client";

import { AdminCard } from "@/components/admin";
import { formatPEN } from "@/lib/currency";
import { supplierPaymentSplit } from "@/lib/orders/payment-plan";
import { SupplierPaymentStep } from "./SupplierPaymentStep";
import type { Sourcing } from "./types";

/** Guided supplier payments: prepare the transfer, then confirm it after it is made. */
export function SupplierPaymentsCard({ orderId, data, onChanged }: { orderId: string; data: Sourcing; onChanged: () => Promise<void> }) {
  const twoPart = data.depositCents !== null;
  const depositPaid = data.paymentStatus === "confirmado";
  const customerBalancePaid = !twoPart || data.balanceStatus === "confirmado";

  return (
    <AdminCard title="Pagos a productores">
      <p className="mb-3 text-[12.5px] text-[#66736a] dark:text-gray-300">
        {twoPart
          ? "Cada pago tiene dos pasos: prepara el medio y los datos del destinatario; luego realiza el pago y confírmalo con su operación. El sistema guarda el registro, pero no transfiere dinero."
          : "Pedido anterior: registra el pago único al productor con los mismos pasos."}
      </p>
      <ul className="space-y-4 text-sm">
        {data.lines.map((line) => {
          const cost = line.supplierUnitCostCents;
          const split = cost === null ? null : supplierPaymentSplit(cost, line.quantity);
          const advanceBlocker = !depositPaid ? "El anticipo se habilita cuando el adelanto del cliente esté confirmado." : null;
          const balanceBlocker = !line.supplierPurchasedAt
            ? "Primero completa el anticipo al proveedor."
            : !customerBalancePaid ? "Primero registra el saldo que recibiste del cliente en «Cobro al cliente»."
              : null;

          return (
            <li key={line.id} className="space-y-2">
              <div>
                <p className="font-bold">{line.productName}{line.variantName ? ` · ${line.variantName}` : ""} · {line.quantity} animales</p>
                <p className="text-[12.5px]">{line.supplierName} · {cost === null ? "Costo no registrado" : `${formatPEN(cost / 100)} por animal · costo total ${formatPEN((cost * line.quantity) / 100)}`}</p>
              </div>
              {split ? (
                twoPart ? <>
                  <SupplierPaymentStep key={`${line.id}-advance`} orderId={orderId} line={line} kind="advance" amountCents={split.firstCents} blockedReason={advanceBlocker} onChanged={onChanged} />
                  <SupplierPaymentStep key={`${line.id}-balance`} orderId={orderId} line={line} kind="balance" amountCents={split.secondCents} blockedReason={balanceBlocker} onChanged={onChanged} />
                </> : (
                  <SupplierPaymentStep key={`${line.id}-advance`} orderId={orderId} line={line} kind="advance" amountCents={split.firstCents + split.secondCents} singlePayment blockedReason={null} onChanged={onChanged} />
                )
              ) : null}
            </li>
          );
        })}
      </ul>
    </AdminCard>
  );
}
