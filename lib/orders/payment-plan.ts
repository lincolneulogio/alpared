/**
 * Modalidad de pago de AlpaRed (plan de negocios, cap. III):
 * - El comprador paga un adelanto del 50 % al confirmarse el pedido y el
 *   saldo contra entrega.
 * - AlpaRed paga al productor en dos partes sincronizadas: el anticipo tras
 *   recibir el adelanto y el saldo tras cobrar el saldo al comprador.
 * Funciones puras, sin dependencias de infraestructura.
 */

/** Porcentaje del adelanto, en tanto por uno. */
export const DEPOSIT_RATE = 0.5;

export interface TwoPartAmount {
  /** Primera parte: adelanto (cliente) o anticipo (proveedor). */
  firstCents: number;
  /** Segunda parte: saldo. */
  secondCents: number;
}

/** Divide un importe en dos partes; el redondeo se queda en la primera. */
export function splitInTwo(totalCents: number, rate = DEPOSIT_RATE): TwoPartAmount {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    throw new RangeError("El importe en céntimos debe ser un entero no negativo.");
  }
  const firstCents = Math.ceil(totalCents * rate);
  return { firstCents, secondCents: totalCents - firstCents };
}

/** Adelanto que el cliente paga al confirmar el pedido. */
export function depositCentsFor(totalCents: number): number {
  return splitInTwo(totalCents).firstCents;
}

export interface OrderAmounts {
  totalCents: number;
  /** null en pedidos antiguos pagados al 100 %. */
  depositCents: number | null;
}

/** Importe del primer cobro: el adelanto, o el total en pedidos antiguos. */
export function firstChargeCents(order: OrderAmounts): number {
  return order.depositCents ?? order.totalCents;
}

/** Saldo contra entrega; 0 en pedidos antiguos. */
export function balanceCents(order: OrderAmounts): number {
  return order.depositCents === null ? 0 : order.totalCents - order.depositCents;
}

/** Costo total de una línea con el proveedor dividido en anticipo y saldo. */
export function supplierPaymentSplit(unitCostCents: number, quantity: number): TwoPartAmount {
  return splitInTwo(unitCostCents * quantity);
}

export interface SupplierPaidLine {
  supplierUnitCostCents: number | null;
  quantity: number;
  supplierPurchasedAt: Date | string | null;
  supplierBalancePaidAt: Date | string | null;
}

/**
 * Importe ya pagado a productores. En pedidos en dos partes el anticipo y el
 * saldo son mitades; en pedidos antiguos el «anticipo» es el pago único.
 */
export function supplierPaidCents(lines: readonly SupplierPaidLine[], twoPart: boolean): number {
  return lines.reduce((sum, line) => {
    if (line.supplierUnitCostCents === null) return sum;
    const split = supplierPaymentSplit(line.supplierUnitCostCents, line.quantity);
    if (!twoPart) return sum + (line.supplierPurchasedAt ? split.firstCents + split.secondCents : 0);
    return sum + (line.supplierPurchasedAt ? split.firstCents : 0) + (line.supplierBalancePaidAt ? split.secondCents : 0);
  }, 0);
}
