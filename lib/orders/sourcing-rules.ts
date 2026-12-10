import { depositCentsFor, supplierPaymentSplit } from "@/lib/orders/payment-plan";

/**
 * Reglas puras del abastecimiento con proveedores. Sin dependencias de
 * infraestructura para poder testearlas de forma aislada.
 */

export interface SourcingLine {
  id: string;
  productId: string;
}

export interface SourcingAssignment {
  itemId: string;
  supplierId: string;
  unitCostCents: number;
}

export interface SourcingSupplier {
  id: string;
  name: string;
}

export interface ResolvedSourcingLine {
  itemId: string;
  supplierId: string;
  supplierName: string;
  unitCostCents: number;
}

export class SourcingRuleError extends Error {
  constructor(message: string, readonly statusCode = 400) {
    super(message);
    this.name = "SourcingRuleError";
  }
}

export interface SourcingOrderState {
  status: string;
  paymentStatus: string;
  sourcingStatus: "pendiente" | "confirmado" | null;
}

/** Solo una solicitud nueva, pendiente y sin pagar admite confirmar el abastecimiento. */
export function assertCanConfirmSourcing(order: SourcingOrderState): void {
  if (order.sourcingStatus !== "pendiente" || order.status !== "pendiente" || order.paymentStatus !== "pendiente") {
    throw new SourcingRuleError("El pedido no admite confirmación de abastecimiento.", 409);
  }
}

/** El anticipo al productor se registra una sola vez y después del adelanto confirmado. */
export function assertCanRegisterPurchase(
  order: SourcingOrderState,
  line: { supplierId: string | null; supplierPurchasedAt: Date | null },
): void {
  if (order.sourcingStatus !== "confirmado" || order.paymentStatus !== "confirmado" || order.status === "cancelado") {
    throw new SourcingRuleError("El anticipo al productor se registra después de confirmar el adelanto del cliente.", 409);
  }
  if (!line.supplierId) throw new SourcingRuleError("La línea no tiene un proveedor asignado.", 409);
  if (line.supplierPurchasedAt) throw new SourcingRuleError("El anticipo de esta línea ya está registrado.", 409);
}

/** El adelanto cobrado al cliente debe alcanzar para pagar los anticipos acordados a los proveedores. */
export function assertCustomerDepositCoversSupplierAdvances(
  saleTotalCents: number,
  lines: readonly { unitCostCents: number; quantity: number }[],
): void {
  const customerDepositCents = depositCentsFor(saleTotalCents);
  const supplierAdvancesCents = lines.reduce(
    (total, line) => total + supplierPaymentSplit(line.unitCostCents, line.quantity).firstCents,
    0,
  );
  if (supplierAdvancesCents > customerDepositCents) {
    throw new SourcingRuleError(
      "El adelanto del cliente no alcanza para cubrir el anticipo de los proveedores. Ajusta el precio o renegocia el costo.",
      409,
    );
  }
}

/**
 * Valida que cada línea del pedido tenga exactamente un proveedor activo y un
 * costo positivo, y devuelve la asignación que se copiará al pedido.
 */
export function resolveSourcingAssignments(
  lines: readonly SourcingLine[],
  assignments: readonly SourcingAssignment[],
  activeSuppliers: readonly SourcingSupplier[],
): ResolvedSourcingLine[] {
  if (lines.length === 0) throw new SourcingRuleError("El pedido no tiene artículos.", 409);
  const byItem = new Map<string, SourcingAssignment>();
  for (const assignment of assignments) {
    if (byItem.has(assignment.itemId)) throw new SourcingRuleError("Cada artículo se asigna una sola vez.");
    byItem.set(assignment.itemId, assignment);
  }
  if (byItem.size !== lines.length) throw new SourcingRuleError("Debes asignar un proveedor a todos los artículos del pedido.");

  const supplierById = new Map(activeSuppliers.map((supplier) => [supplier.id, supplier]));
  return lines.map((line) => {
    const assignment = byItem.get(line.id);
    if (!assignment) throw new SourcingRuleError("Debes asignar un proveedor a todos los artículos del pedido.");
    const supplier = supplierById.get(assignment.supplierId);
    if (!supplier) throw new SourcingRuleError("Un proveedor no existe o está inactivo.", 409);
    if (!Number.isSafeInteger(assignment.unitCostCents) || assignment.unitCostCents <= 0) {
      throw new SourcingRuleError("El costo acordado debe ser mayor que cero.");
    }
    return {
      itemId: line.id,
      supplierId: supplier.id,
      supplierName: supplier.name,
      unitCostCents: assignment.unitCostCents,
    };
  });
}
