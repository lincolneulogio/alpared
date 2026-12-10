export type SourcingLine = {
  id: string;
  productId: string;
  productName: string;
  variantName: string;
  quantity: number;
  supplierName: string | null;
  supplierUnitCostCents: number | null;
  supplierPurchasedAt: string | null;
  supplierAdvancePreparedAt: string | null;
  supplierAdvanceMethod: "efectivo" | "yape" | "transferencia" | null;
  supplierAdvanceDestination: string | null;
  supplierAdvanceReference: string | null;
  supplierAdvanceReceiptUrl: string | null;
  supplierBalancePaidAt: string | null;
  supplierBalancePreparedAt: string | null;
  supplierBalanceMethod: "efectivo" | "yape" | "transferencia" | null;
  supplierBalanceDestination: string | null;
  supplierBalanceReference: string | null;
  supplierBalanceReceiptUrl: string | null;
};

export type Sourcing = {
  sourcingStatus: "pendiente" | "confirmado" | null;
  paymentStatus: string;
  balanceStatus: "pendiente" | "confirmado";
  depositCents: number | null;
  totalCents: number;
  logisticsCostCents: number | null;
  logisticsPerAnimalCents: number;
  lines: SourcingLine[];
  defaults: { productId: string; supplierId: string | null; costPriceCents: number | null }[];
  suppliers: { id: string; name: string }[];
};

export function sourcingUrl(orderId: string): string {
  return `admin/orders/${encodeURIComponent(orderId)}/sourcing`;
}

/** Convierte un importe escrito en soles ("12,50") a céntimos; null si no es válido. */
export function solesInputToCents(value: string, { allowZero = false } = {}): number | null {
  const amount = Number(value.replace(",", "."));
  if (!value.trim() || !Number.isFinite(amount) || amount < 0 || (!allowZero && amount === 0)) return null;
  return Math.round(amount * 100);
}
