import { eq, sql } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { twoFactor } from "better-auth/plugins";

import { env } from "@/lib/env";
import { db } from "@/lib/db";
import { createAuthEmailHtml, sendEmail } from "@/lib/email";
import { authBootstrap, authSchema, user } from "@/lib/db/schema/auth";
import { passwordSchema } from "@/lib/validations/auth";
import { registrationUserSchema } from "@/lib/validations/auth-db";

const appUrl = env.NEXT_PUBLIC_APP_URL;

export const auth = betterAuth({
  appName: "AlpaRed",
  baseURL: appUrl,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: authSchema,
  }),
  session: {
    expiresIn: 60 * 30, // 30 minutos (1800 segundos) de inactividad máxima
    updateAge: 60 * 5, // actualiza la fecha de expiración si hay actividad cada 5 minutos
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user: accountUser, url }) => {
      await sendEmail({
        to: accountUser.email,
        subject: "Restablece tu contraseña — AlpaRed",
        text: `Hola ${accountUser.name},\n\nPara elegir una nueva contraseña, abre este enlace (válido por tiempo limitado):\n${url}\n\nSi no solicitaste este cambio, ignora este mensaje.`,
        html: await createAuthEmailHtml({
          name: accountUser.name,
          preheader:
            "Sigue el enlace para crear una nueva contraseña de forma segura.",
          heading: "Restablece tu contraseña",
          message:
            "Recibimos una solicitud para cambiar la contraseña de tu cuenta. Usa el botón para elegir una nueva.",
          actionLabel: "Crear nueva contraseña",
          url,
          footer:
            "Si no solicitaste este cambio, puedes ignorar este mensaje. Tu contraseña no cambiará. Por seguridad, el enlace vence después de un tiempo limitado.",
        }),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user: accountUser, url }) => {
      await sendEmail({
        to: accountUser.email,
        subject: "Verifica tu correo — AlpaRed",
        text: `Hola ${accountUser.name},\n\nConfirma tu correo electrónico abriendo este enlace:\n${url}\n\nSi no creaste una cuenta en AlpaRed, ignora este mensaje.`,
        html: await createAuthEmailHtml({
          name: accountUser.name,
          preheader: "Confirma tu correo para activar tu cuenta de AlpaRed.",
          heading: "¡Bienvenido a AlpaRed!",
          message:
            "Solo falta confirmar tu correo electrónico para activar tu cuenta y empezar a disfrutar de AlpaRed.",
          actionLabel: "Verificar mi correo",
          url,
          footer:
            "Si no creaste una cuenta en AlpaRed, ignora este mensaje. No activaremos ninguna cuenta sin tu confirmación.",
        }),
      });
    },
  },
  user: {
    additionalFields: {
      phoneNumber: {
        type: "string",
        required: false,
        input: true,
      },
      termsAccepted: {
        type: "boolean",
        required: true,
        input: true,
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "CUSTOMER",
        input: false,
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  trustedOrigins: [appUrl],
  plugins: [
    // Verificación en dos pasos (TOTP + códigos de respaldo); obligatoria para el personal.
    twoFactor({
      issuer: "AlpaRed",
      trustDeviceMaxAge: 7 * 24 * 60 * 60,
    }),
  ],
  databaseHooks: {
    user: {
      create: {
        after: async (createdUser) => {
          await db.transaction(async (transaction) => {
            const [claim] = await transaction
              .insert(authBootstrap)
              .values({
                key: "initial-superadmin",
                assignedUserId: createdUser.id,
              })
              .onConflictDoNothing()
              .returning({ key: authBootstrap.key });

            if (!claim) return;

            await transaction
              .update(user)
              .set({ role: "SUPERADMIN" })
              .where(eq(user.id, createdUser.id));
          });
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      const body = context.body as Record<string, unknown> | undefined;
      if (
        context.path === "/sign-in/email" &&
        typeof body?.email === "string"
      ) {
        const email = body.email.trim().toLowerCase();
        const [accountUser] = await db
          .select({ isActive: user.isActive })
          .from(user)
          .where(sql`lower(${user.email}) = ${email}`)
          .limit(1);
        if (accountUser && !accountUser.isActive) {
          throw new APIError("FORBIDDEN", {
            message: "Esta cuenta está desactivada. Contacta con soporte.",
          });
        }
      }

      if (
        context.path !== "/sign-up/email" &&
        context.path !== "/reset-password"
      ) {
        return;
      }
      if (context.path === "/sign-up/email") {
        const userResult = registrationUserSchema.safeParse(body);
        if (!userResult.success) {
          throw new APIError("BAD_REQUEST", {
            message:
              userResult.error.issues[0]?.message ??
              "Revisa los datos del registro.",
          });
        }
      }

      const password =
        context.path === "/sign-up/email" ? body?.password : body?.newPassword;
      const passwordResult = passwordSchema.safeParse(password);
      if (!passwordResult.success) {
        throw new APIError("BAD_REQUEST", {
          message:
            passwordResult.error.issues[0]?.message ??
            "La contraseña no cumple los requisitos.",
        });
      }
    }),
  },
});
