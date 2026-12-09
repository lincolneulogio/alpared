import { supplierPaymentSplit } from "@/lib/orders/payment-plan";

/**
 * Posición de caja de los pedidos en curso: el dinero cobrado no es todo
 * ganancia; una parte corresponde al productor y al transporte.
 */

export interface TreasuryLine {
  unitCostCents: number | null;
  quantity: number;
  advancePaid: boolean;
  balancePaid: boolean;
}

export interface TreasuryOrder {
  depositCents: number;
  depositConfirmed: boolean;
  balanceCents: number;
  balanceConfirmed: boolean;
  lines: readonly TreasuryLine[];
}

export interface TreasuryPosition {
  /** Pedidos en curso con adelanto confirmado. */
  activeOrders: number;
  /** Cobrado a clientes en pedidos en curso (adelantos y saldos). */
  collectedCents: number;
  /** Saldos que los clientes pagarán contra entrega. */
  receivableCents: number;
  /** Anticipos al productor aún no pagados. */
  supplierAdvancesDueCents: number;
  /** Saldos al productor aún no pagados. */
  supplierBalancesDueCents: number;
  /** Dinero cobrado que todavía pertenece a proveedores (no es margen). */
  committedToSuppliersCents: number;
}

export function treasuryPosition(orders: readonly TreasuryOrder[]): TreasuryPosition {
  const position: TreasuryPosition = {
    activeOrders: 0,
    collectedCents: 0,
    receivableCents: 0,
    supplierAdvancesDueCents: 0,
    supplierBalancesDueCents: 0,
    committedToSuppliersCents: 0,
  };
  for (const order of orders) {
    if (!order.depositConfirmed) continue;
    position.activeOrders += 1;
    position.collectedCents += order.depositCents + (order.balanceConfirmed ? order.balanceCents : 0);
    if (!order.balanceConfirmed) position.receivableCents += order.balanceCents;
    for (const line of order.lines) {
      if (line.unitCostCents === null) continue;
      const split = supplierPaymentSplit(line.unitCostCents, line.quantity);
      const advanceDue = line.advancePaid ? 0 : split.firstCents;
      const balanceDue = line.balancePaid ? 0 : split.secondCents;
      position.supplierAdvancesDueCents += advanceDue;
      position.supplierBalancesDueCents += balanceDue;
      // El saldo al productor solo sale de caja después de cobrar el saldo al cliente.
      position.committedToSuppliersCents += advanceDue + (order.balanceConfirmed ? balanceDue : 0);
    }
  }
  return position;
}
