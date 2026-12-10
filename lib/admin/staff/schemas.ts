import { z } from "zod";

const idField = z.string().trim().min(1);

export const inviteInput = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z
      .email()
      .max(254)
      .transform((email) => email.trim().toLowerCase()),
  })
  .strict();

export const updateInput = z
  .object({
    id: idField,
    role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
    isActive: z.boolean().optional(),
    /** Borra el segundo factor (p. ej. teléfono perdido): deberá configurarlo de nuevo al ingresar. */
    resetTwoFactor: z.literal(true).optional(),
  })
  .strict()
  .refine((value) => value.role !== undefined || value.isActive !== undefined || value.resetTwoFactor !== undefined);

export const cancelInvitationInput = z.object({ id: idField }).strict();

export type InviteInput = z.infer<typeof inviteInput>;
export type UpdateInput = z.infer<typeof updateInput>;
