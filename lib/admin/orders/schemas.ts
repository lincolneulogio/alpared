import { z } from "zod";

export const statusInput = z.object({
  id: z.string().min(1),
  status: z.enum(["pendiente", "confirmado", "preparando", "en-camino", "entregado", "cancelado"]),
}).strict();

export const paymentInput = z.object({
  status: z.enum(["pendiente", "confirmado", "rechazado", "reembolso"]).optional(),
  reference: z.string().trim().max(120).optional(),
  rejectReason: z.string().trim().max(500).optional(),
}).strict().refine((payment) => payment.status !== undefined || payment.reference !== undefined);

export const shipmentInput = z.object({
  carrier: z.string().trim().max(120),
  tracking: z.string().trim().max(120),
  status: z.enum(["pendiente", "preparando", "en-ruta", "entregado", "incidencia"]),
}).strict();

export const orderPatchInput = z.union([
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
export type ShipmentInput = z.infer<typeof shipmentInput>;
export type StatusInput = z.infer<typeof statusInput>;
