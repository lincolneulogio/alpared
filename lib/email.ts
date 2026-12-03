import "server-only";

import * as React from "react";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import { render } from "@react-email/render";
import pRetry from "p-retry";

import { env } from "@/lib/env";
import {
  AuthActionEmail,
  type AuthActionEmailProps,
} from "@/components/emails/AuthActionEmail";
import {
  OrderAdminEmail,
  type OrderAdminEmailProps,
  type OrderAdminEmailLine,
  type OrderAdminEmailDetail,
} from "@/components/emails/OrderAdminEmail";

export type {
  AuthActionEmailProps,
  OrderAdminEmailProps,
  OrderAdminEmailLine,
  OrderAdminEmailDetail,
};

export type EmailProvider = "resend" | "smtp";

/**
 * Determina el proveedor de correo según el entorno y la configuración disponible:
 * - Producción (Vercel): Resend mediante API HTTPS.
 * - Desarrollo local / Test: Mailtrap (Nodemailer SMTP) si está configurado, o Resend si hay RESEND_API_KEY.
 */
export function getEmailProvider(): EmailProvider {
  if (env.NODE_ENV === "production") {
    return "resend";
  }

  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD) {
    return "smtp";
  }

  if (env.RESEND_API_KEY) {
    return "resend";
  }

  return "smtp";
}

let cachedResend: Resend | null = null;

function getResendClient(): Resend {
  if (!cachedResend) {
    if (!env.RESEND_API_KEY) {
      throw new Error(
        "Falta configurar la variable de entorno RESEND_API_KEY para enviar correos en producción."
      );
    }
    cachedResend = new Resend(env.RESEND_API_KEY);
  }
  return cachedResend;
}

let cachedTransporter: Transporter | null = null;

function getSmtpTransporter(): Transporter {
  if (!cachedTransporter) {
    if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_USER || !env.SMTP_PASSWORD) {
      throw new Error(
        "Faltan variables SMTP para el entorno de desarrollo (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD). " +
        "Configura Mailtrap en .env.local o define RESEND_API_KEY."
      );
    }
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
    });
  }
  return cachedTransporter;
}

/**
 * Obtiene la dirección de remitente según el proveedor activo.
 */
export function getFromAddress(provider: EmailProvider): string {
  if (provider === "resend") {
    return (
      env.RESEND_FROM_EMAIL ||
      env.SMTP_FROM ||
      "AlpaRed <onboarding@resend.dev>"
    );
  }
  return env.SMTP_FROM || env.RESEND_FROM_EMAIL || "AlpaRed <no-reply@alpared.pe>";
}

/**
 * Genera el HTML para correos transaccionales de autenticación y verificación
 * usando componentes modulares de React Email.
 */
export async function createAuthEmailHtml(
  props: AuthActionEmailProps,
): Promise<string> {
  return render(React.createElement(AuthActionEmail, props));
}

/**
 * Genera el HTML para notificaciones de pedidos de administración
 * con diseño estructurado de React Email.
 */
export async function createOrderAdminEmailHtml(
  props: OrderAdminEmailProps,
): Promise<string> {
  return render(React.createElement(OrderAdminEmail, props));
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  replyTo,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}) {
  const provider = getEmailProvider();
  const from = getFromAddress(provider);

  await pRetry(
    async () => {
      if (provider === "resend") {
        const resend = getResendClient();
        const response = await resend.emails.send({
          from,
          to,
          subject,
          text,
          html,
          ...(replyTo ? { replyTo } : {}),
        });

        if (response.error) {
          throw new Error(
            `Error en Resend API (${response.error.name}): ${response.error.message}`
          );
        }

        return response.data;
      }

      const transporter = getSmtpTransporter();
      return await transporter.sendMail({
        from,
        to,
        subject,
        text,
        html,
        ...(replyTo ? { replyTo } : {}),
      });
    },
    {
      retries: 2,
      minTimeout: 800,
      factor: 2,
    }
  );
}
