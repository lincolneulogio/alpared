/**
 * @t3-oss/env-nextjs — valida variables de entorno en build y runtime.
 * Agrega variables aquí antes de usarlas en el código cliente/servidor.
 */
import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Variables del servidor (nunca expuestas al cliente).
   */
  server: {
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().url(),
    BETTER_AUTH_SECRET: z.string().min(32),

    // Resend (producción en Vercel mediante API HTTPS)
    RESEND_API_KEY: z.string().min(1).optional(),
    RESEND_FROM_EMAIL: z.string().min(1).optional(),

    // SMTP / Mailtrap (desarrollo local)
    SMTP_HOST: z.string().min(1).optional(),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    SMTP_USER: z.string().min(1).optional(),
    SMTP_PASSWORD: z.string().min(1).optional(),
    SMTP_FROM: z.string().min(1).optional(),

    UPLOADTHING_TOKEN: z.string().min(1).optional(),
    /** Secreto que Vercel Schedules envía como `Authorization: Bearer …` a las tareas programadas. */
    CRON_SECRET: z.string().min(16).optional(),
    CULQI_SECRET_KEY: z.string().min(1).optional(),
  },

  /**
   * Variables públicas (deben comenzar con NEXT_PUBLIC_).
   */
  client: {
    // Sin barra final: el código concatena rutas como `${NEXT_PUBLIC_APP_URL}/api`.
    NEXT_PUBLIC_APP_URL: z
      .string()
      .url()
      .default("http://localhost:3000")
      .transform((url) => url.replace(/\/+$/, "")),
    NEXT_PUBLIC_CULQI_PUBLIC_KEY: z.string().min(1).optional(),
  },

  /**
   * Mapeo explícito: necesario para que Next.js reemplace correctamente en build.
   */
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASSWORD: process.env.SMTP_PASSWORD,
    SMTP_FROM: process.env.SMTP_FROM,
    UPLOADTHING_TOKEN: process.env.UPLOADTHING_TOKEN,
    CRON_SECRET: process.env.CRON_SECRET,
    CULQI_SECRET_KEY: process.env.CULQI_SECRET_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_CULQI_PUBLIC_KEY: process.env.NEXT_PUBLIC_CULQI_PUBLIC_KEY,
  },

  /**
   * Permite omitir la validación en entornos de CI donde las vars no están definidas.
   * Pon SKIP_ENV_VALIDATION=1 en tu pipeline si es necesario.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,

  /**
   * Hace que las cadenas vacías sean tratadas como undefined.
   */
  emptyStringAsUndefined: true,
});
