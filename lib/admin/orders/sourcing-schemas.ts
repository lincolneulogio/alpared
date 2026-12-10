import { z } from "zod";

/** Confirmación con los productores: productor y costo acordado por línea. */
export const sourcingConfirmationInput = z.object({
  lines: z.array(z.object({
    itemId: z.string().min(1).max(128),
    supplierId: z.string().min(1).max(128),
    unitCostCents: z.number().int().positive().max(1_000_000_000),
  }).strict()).min(1).max(50),
  /** Flete y SENASA estimados del lote; se puede corregir después. */
  logisticsCostCents: z.number().int().min(0).max(1_000_000_000).optional(),
}).strict();

export type SourcingConfirmationInput = z.infer<typeof sourcingConfirmationInput>;

/** Pago al productor en dos pasos: preparar (medio y destino) y confirmar (operación y comprobante). */
export const supplierPaymentInput = z.object({
  itemId: z.string().min(1).max(128),
  kind: z.enum(["advance", "balance"]),
  action: z.enum(["prepare", "complete"]),
  method: z.enum(["efectivo", "yape", "transferencia"]).optional(),
  destination: z.string().trim().max(200).optional(),
  reference: z.string().trim().max(120).optional(),
  receiptKey: z.string().trim().min(1).max(200).regex(/^supplier-payment-receipts\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/).optional(),
}).strict().superRefine((payment, ctx) => {
  if (payment.action === "prepare") {
    if (!payment.method) ctx.addIssue({ code: "custom", path: ["method"], message: "Selecciona el medio de pago." });
    if (payment.method !== "efectivo" && !payment.destination?.trim()) {
      ctx.addIssue({ code: "custom", path: ["destination"], message: "Ingresa la cuenta o número de destino." });
    }
  }
});
