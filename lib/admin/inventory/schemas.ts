import { z } from "zod";

export const thresholdInput = z.object({
  minStock: z.number().int().min(0).max(100_000),
}).strict();

export const movementInput = z.object({
  productId: z.string().trim().min(1).max(128),
  variantId: z.string().trim().min(1).max(128).nullable().optional(),
  type: z.enum(["entrada", "salida", "ajuste"]),
  quantity: z.number().int().min(-100_000).max(100_000).refine((quantity) => quantity !== 0),
  reason: z.string().trim().min(1).max(300),
}).strict();

export type MovementInput = z.infer<typeof movementInput>;
