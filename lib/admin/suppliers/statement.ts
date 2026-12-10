/**
 * Estado de cuenta de un proveedor: lo que AlpaRed le ha pagado y lo que le debe,
 * línea a línea. Funciones puras; el anticipo y el saldo siguen `supplierPaymentSplit`.
 */
import { supplierPaymentSplit } from "@/lib/orders/payment-plan";

export interface SupplierStatementSource {
  itemId: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  orderDate: Date;
  productName: string;
  quantity: number;
  unitCostCents: number;
  /** null en pedidos de pago único: el anticipo cubre todo el costo. */
  depositCents: number | null;
  advancePaidAt: Date | null;
  balancePaidAt: Date | null;
}

export type StatementLineStatus = "pagado" | "anticipo-pendiente" | "saldo-pendiente" | "cancelado";

export interface SupplierStatementLine {
  itemId: string;
  orderId: string;
  orderNumber: string;
  orderDate: string;
  productName: string;
  quantity: number;
  costCents: number;
  advanceCents: number;
  balanceCents: number;
  paidCents: number;
  dueCents: number;
  status: StatementLineStatus;
}

export interface SupplierStatementTotals {
  costCents: number;
  paidCents: number;
  dueCents: number;
  advancesDueCents: number;
  balancesDueCents: number;
  /** Pagado al productor en pedidos que luego se cancelaron: a recuperar o compensar. */
  paidOnCancelledCents: number;
}

export interface SupplierStatement {
  lines: SupplierStatementLine[];
  totals: SupplierStatementTotals;
}

function statementLine(source: SupplierStatementSource): SupplierStatementLine {
  const split = supplierPaymentSplit(source.unitCostCents, source.quantity);
  const costCents = split.firstCents + split.secondCents;
  const twoPart = source.depositCents !== null;
  const advanceCents = twoPart ? split.firstCents : costCents;
  const balanceCents = twoPart ? split.secondCents : 0;
  const paidCents = (source.advancePaidAt ? advanceCents : 0) + (source.balancePaidAt ? balanceCents : 0);
  const cancelled = source.orderStatus === "cancelado";
  const dueCents = cancelled ? 0 : costCents - paidCents;
  const status: StatementLineStatus = cancelled
    ? "cancelado"
    : dueCents === 0 ? "pagado" : source.advancePaidAt ? "saldo-pendiente" : "anticipo-pendiente";

  return {
    itemId: source.itemId,
    orderId: source.orderId,
    orderNumber: source.orderNumber,
    orderDate: source.orderDate.toISOString(),
    productName: source.productName,
    quantity: source.quantity,
    costCents: cancelled ? paidCents : costCents,
    advanceCents,
    balanceCents,
    paidCents,
    dueCents,
    status,
  };
}

/** Agrupa las líneas abastecidas por el proveedor; las más recientes primero. */
export function buildSupplierStatement(sources: readonly SupplierStatementSource[]): SupplierStatement {
  const lines = [...sources]
    .sort((a, b) => b.orderDate.getTime() - a.orderDate.getTime())
    .map(statementLine);
  const totals = lines.reduce<SupplierStatementTotals>((sum, line) => ({
    costCents: sum.costCents + line.costCents,
    paidCents: sum.paidCents + line.paidCents,
    dueCents: sum.dueCents + line.dueCents,
    advancesDueCents: sum.advancesDueCents + (line.status === "anticipo-pendiente" ? line.advanceCents : 0),
    balancesDueCents: sum.balancesDueCents + (line.status === "cancelado" ? 0 : line.dueCents - (line.status === "anticipo-pendiente" ? line.advanceCents : 0)),
    paidOnCancelledCents: sum.paidOnCancelledCents + (line.status === "cancelado" ? line.paidCents : 0),
  }), { costCents: 0, paidCents: 0, dueCents: 0, advancesDueCents: 0, balancesDueCents: 0, paidOnCancelledCents: 0 });
  return { lines, totals };
}
