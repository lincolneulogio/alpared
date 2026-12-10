import { z } from "zod";

export const statusInput = z.object({
  id: z.string().min(1),
  status: z.enum(["pendiente", "confirmado", "preparando", "en-camino", "entregado", "cancelado"]),
}).strict();

export const paymentInput = z.object({
  status: z.enum(["pendiente", "confirmado", "rechazado", "reembolso"]).optional(),
  reference: z.string().trim().max(120).optional(),
  rejectReason: z.string().trim().max(500).optional(),
  /** Obligatorio al reembolsar: queda en el pedido y en la auditoría. */
  refundReason: z.string().trim().max(500).optional(),
  /** El equipo confirma que sabe que ya pagó a productores y asume ese importe. */
  acknowledgeSupplierPayments: z.boolean().optional(),
}).strict().refine((payment) => payment.status !== undefined || payment.reference !== undefined);

export const shipmentInput = z.object({
  carrier: z.string().trim().max(120),
  tracking: z.string().trim().max(120),
  status: z.enum(["pendiente", "preparando", "en-ruta", "entregado", "incidencia"]),
}).strict();

/** Saldo contra entrega: se registra tras recibir efectivo, Yape, transferencia o tarjeta. */
export const balanceInput = z.object({
  method: z.enum(["efectivo", "yape", "transferencia", "tarjeta"]),
  reference: z.string().trim().max(120).optional(),
}).strict().refine((balance) => balance.method === "efectivo" || Boolean(balance.reference?.trim()), {
  path: ["reference"],
  message: "Ingresa el código de operación o recibo del pago.",
});

/** Corrige un saldo registrado por error; el motivo queda en la auditoría. */
export const balanceRevertInput = z.object({
  reason: z.string().trim().min(5, "Explica brevemente por qué se revierte el saldo.").max(500),
}).strict();

export const orderPatchInput = z.union([
  z.object({ id: z.string().min(1), balance: balanceInput }).strict(),
  z.object({ id: z.string().min(1), balanceRevert: balanceRevertInput }).strict(),
  z.object({ id: z.string().min(1), logisticsCostCents: z.number().int().min(0).max(1_000_000_000).nullable() }).strict(),
  z.object({ id: z.string().min(1), payment: paymentInput }).strict(),
  z.object({ id: z.string().min(1), shipment: shipmentInput, notifyCustomer: z.boolean().default(false) }).strict(),
  z.object({ id: z.string().min(1), internalNotes: z.string().trim().max(5000) }).strict(),
]);

export const STATUS_LABEL: Record<z.infer<typeof statusInput>["status"], string> = {
  pendiente: "pendiente de pago",
  confirmado: "confirmado",
  preparando: "en preparación",
  "en-camino": "en camino",
  entregado: "entregado",
  cancelado: "cancelado",
};

export type OrderPatchInput = z.infer<typeof orderPatchInput>;
export type PaymentInput = z.infer<typeof paymentInput>;
export type BalanceInput = z.infer<typeof balanceInput>;
export type BalanceRevertInput = z.infer<typeof balanceRevertInput>;
export type ShipmentInput = z.infer<typeof shipmentInput>;
export type StatusInput = z.infer<typeof statusInput>;
