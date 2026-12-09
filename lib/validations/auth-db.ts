import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Carga los mensajes de validación en español.
import "./errors";

import { user } from "@/lib/db/schema/auth";

const userInsertSchema = createInsertSchema(user, {
  name: (schema) => schema.min(2).max(120),
  email: (schema) => schema.email().max(254),
});

export const registrationUserSchema = userInsertSchema
  .pick({ name: true, email: true, phoneNumber: true, termsAccepted: true })
  .extend({
    phoneNumber: z.string().trim().min(7).max(24),
    termsAccepted: z.literal(true),
  });

export type RegistrationUserInput = z.infer<typeof registrationUserSchema>;
