import { z } from "zod";

/** Código TOTP de la app autenticadora: 6 dígitos (se toleran espacios al copiarlo). */
export const totpCodeSchema = z
  .string()
  .transform((value) => value.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, "Ingresa los 6 dígitos de tu app autenticadora."));

/** Código de respaldo de un solo uso (Better Auth los genera como `xxxxx-xxxxx`). */
export const backupCodeSchema = z
  .string()
  .trim()
  .min(8, "Ingresa uno de tus códigos de respaldo.")
  .max(32, "El código de respaldo no es válido.");

const MESSAGES: Record<string, string> = {
  INVALID_CODE: "El código no es correcto o ya venció. Prueba con el código actual.",
  INVALID_BACKUP_CODE: "Ese código de respaldo no es válido o ya se usó.",
  ACCOUNT_TEMPORARILY_LOCKED:
    "Demasiados intentos fallidos. Tu cuenta quedó bloqueada 15 minutos por seguridad.",
  INVALID_TWO_FACTOR_COOKIE: "La verificación caducó. Vuelve a ingresar tu correo y contraseña.",
  TOTP_NOT_ENABLED: "La verificación en dos pasos no está activada en esta cuenta.",
  TWO_FACTOR_NOT_ENABLED: "La verificación en dos pasos no está activada en esta cuenta.",
  INVALID_PASSWORD: "La contraseña no es correcta.",
};

/** Traduce los errores del complemento twoFactor de Better Auth a mensajes para el usuario. */
export function twoFactorErrorMessage(
  error: { code?: string; status?: number } | null | undefined,
  fallback: string,
): string {
  if (error?.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error?.status === 429) return "Demasiados intentos. Espera un momento e inténtalo de nuevo.";
  return fallback;
}

/** Secreto en base32 de un URI `otpauth://`, agrupado de 4 en 4 para teclearlo a mano. */
export function manualEntrySecret(totpUri: string): string | null {
  try {
    const secret = new URL(totpUri).searchParams.get("secret");
    return secret ? secret.replace(/(.{4})(?=.)/g, "$1 ") : null;
  } catch {
    return null;
  }
}
