import { z } from "zod";

// Carga los mensajes de validación en español.
import "./errors";
import { CONTACT_SUBJECTS } from "@/lib/contact";

const emailInput = z.email().trim().max(254).transform((email) => email.toLowerCase());

export const contactMessageInput = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailInput,
  phone: z.string().trim().max(40).transform((phone) => phone || null),
  subject: z.enum(CONTACT_SUBJECTS),
  message: z.string().trim().min(10).max(3000),
});

export const newsletterSubscriptionInput = z.object({
  email: emailInput,
});
