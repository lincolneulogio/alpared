import { z } from "zod";

import { isValidUbigeo } from "@/lib/geo/ubigeo";

/** Solicitud de pedido enviada desde el checkout. */
export const orderInput = z
  .object({
    lines: z
      .array(
        z
          .object({
            productId: z.string().trim().min(1).max(128),
            variantId: z.string().trim().min(1).max(128).nullable().optional(),
            qty: z.number().int().min(1).max(10000),
          })
          .strict(),
      )
      .min(1)
      .max(50)
      .superRefine((lines, context) => {
        const keys = new Set<string>();
        for (const [index, line] of lines.entries()) {
          const key = `${line.productId}:${line.variantId ?? ""}`;
          if (keys.has(key)) {
            context.addIssue({ code: "custom", message: "No se permiten artículos duplicados en el pedido.", path: [index, "productId"] });
          }
          keys.add(key);
        }
      }),
    buyer: z
      .object({
        name: z.string().trim().min(2).max(160),
        email: z.string().trim().email().max(254),
        phone: z.string().trim().min(7).max(30),
        dni: z.string().trim().max(8).optional().default(""),
        documentKind: z.enum(["boleta", "factura"]).default("boleta"),
        ruc: z.string().trim().max(11).optional().default(""),
        businessName: z.string().trim().max(160).optional().default(""),
      })
      .strict()
      .superRefine((buyer, context) => {
        if (buyer.documentKind === "factura" && !/^\d{11}$/.test(buyer.ruc)) {
          context.addIssue({ code: "custom", message: "La factura requiere un RUC de 11 dígitos.", path: ["ruc"] });
        }
        if (buyer.documentKind === "factura" && buyer.businessName.trim().length < 2) {
          context.addIssue({ code: "custom", message: "La factura requiere la razón social.", path: ["businessName"] });
        }
        if (buyer.dni && !/^\d{8}$/.test(buyer.dni)) {
          context.addIssue({ code: "custom", message: "El DNI debe tener 8 dígitos.", path: ["dni"] });
        }
      }),
    shipping: z
      .object({
        department: z.string().trim().min(1).max(100),
        province: z.string().trim().min(1).max(100),
        district: z.string().trim().min(1).max(100),
        address: z.string().trim().min(5).max(500),
        method: z.enum(["nacional", "recojo"]),
      })
      .strict()
      .refine(
        (shipping) => isValidUbigeo(shipping.department, shipping.province, shipping.district),
        { message: "Selecciona un departamento, provincia y distrito válidos.", path: ["district"] },
      ),
    payment: z.enum(["yape", "transferencia", "efectivo", "tarjeta"]),
    paymentReference: z.string().trim().max(120).optional().default(""),
    acceptedTerms: z.literal(true),
  })
  .strict();

export type OrderInput = z.infer<typeof orderInput>;
