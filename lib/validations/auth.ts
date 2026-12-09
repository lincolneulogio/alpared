import { z } from "zod";

// Carga los mensajes de validación en español.
import "./errors";

export const passwordSchema = z
  .string()
  .min(10, "La contraseña debe tener al menos 10 caracteres.")
  .max(128, "La contraseña no puede superar los 128 caracteres.")
  .regex(/[A-Z]/, "Incluye al menos una letra mayúscula.")
  .regex(/[0-9]/, "Incluye al menos un número.")
  .regex(/[^A-Za-z0-9]/, "Incluye al menos un carácter especial.");

export const signInSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.email().max(254),
    phoneNumber: z.string().trim().min(7).max(24),
    password: passwordSchema,
    confirmPassword: z.string(),
    termsAccepted: z.literal(true),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden.",
  });

export const resetRequestSchema = z.object({
  email: z.email().max(254),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
