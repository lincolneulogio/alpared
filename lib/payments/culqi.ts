import "server-only";

import pRetry, { AbortError } from "p-retry";
import { z } from "zod";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface CulqiChargeInput {
  amountCents: number;
  email: string;
  token: string;
  description: string;
  orderId: string;
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  phone: string;
}

interface CulqiErrorBody {
  user_message?: string;
  merchant_message?: string;
  type?: string;
}

export function culqiConfigured(): boolean {
  return Boolean(env.CULQI_SECRET_KEY && env.NEXT_PUBLIC_CULQI_PUBLIC_KEY);
}

const chargeForReconciliation = z.object({
  object: z.literal("charge"),
  id: z.string(),
  amount: z.number().int().positive(),
  current_amount: z.number().int().nonnegative(),
  amount_refunded: z.number().int().nonnegative(),
  currency: z.literal("PEN"),
  response_code: z.string(),
  state: z.string(),
  metadata: z.object({ order_id: z.string().min(1) }),
});

export async function getCulqiChargeOutcomeForReconciliation(chargeId: string) {
  if (!env.CULQI_SECRET_KEY) throw new Error("Culqi no está configurado.");
  const response = await fetch(`https://api.culqi.com/v2/charges/${encodeURIComponent(chargeId)}`, {
    headers: { Authorization: `Bearer ${env.CULQI_SECRET_KEY}` },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`No se pudo consultar el cargo en Culqi (${response.status}).`);
  const parsed = chargeForReconciliation.safeParse(await response.json());
  if (!parsed.success || parsed.data.id !== chargeId) {
    throw new Error("El cargo no tiene datos verificables para conciliar.");
  }
  if (parsed.data.amount_refunded !== 0) {
    throw new Error("El cargo no es una venta exitosa sin reembolsos verificable.");
  }
  if (parsed.data.response_code === "venta_exitosa" && parsed.data.state === "Exitosa" &&
      parsed.data.current_amount === parsed.data.amount) {
    return { outcome: "successful" as const, charge: parsed.data };
  }
  if (parsed.data.state === "Rechazada" && parsed.data.current_amount === 0) {
    return { outcome: "rejected" as const, charge: parsed.data };
  }
  throw new Error("El cargo no es una venta exitosa ni un rechazo definitivo verificable.");
}

export async function getCulqiChargeForReconciliation(chargeId: string) {
  const result = await getCulqiChargeOutcomeForReconciliation(chargeId);
  if (result.outcome !== "successful") {
    throw new Error("El cargo no es una venta exitosa sin reembolsos verificable.");
  }
  return result.charge;
}

/**
 * Crea un cargo con tarjeta mediante la API de Culqi aplicando
 * retroceso exponencial con p-retry ante fallos transitorios de red o 5xx.
 * Errores de cliente (4xx como fondos insuficientes o tarjeta inválida)
 * abortan de inmediato sin reintentos innecesarios.
 */
export async function createCulqiCharge(
  input: CulqiChargeInput,
  options: { retries?: number } = {},
): Promise<string> {
  if (!env.CULQI_SECRET_KEY) {
    throw new AbortError(
      "Falta CULQI_SECRET_KEY en el servidor. La llave pública no alcanza para cobrar.",
    );
  }

  return pRetry(
    async (attemptNumber) => {
      let response: Response;
      try {
        response = await fetch("https://api.culqi.com/v2/charges", {
          method: "POST",
          signal: AbortSignal.timeout(10000), // 10s de timeout por intento
          headers: {
            Authorization: `Bearer ${env.CULQI_SECRET_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: input.amountCents,
            currency_code: "PEN",
            email: input.email,
            source_id: input.token,
            description: input.description.slice(0, 80),
            metadata: { order_id: input.orderId },
            antifraud_details: {
              address: input.address.slice(0, 120),
              address_city: input.city.slice(0, 60),
              country_code: "PE",
              first_name: input.firstName.slice(0, 50),
              last_name: input.lastName.slice(0, 50),
              phone_number: input.phone.replace(/\D/g, "").slice(0, 15),
            },
          }),
        });
      } catch (networkError) {
        throw new Error(
          `Fallo de conexión con Culqi (intento ${attemptNumber}): ${
            networkError instanceof Error
              ? networkError.message
              : "Error de red"
          }`,
        );
      }

      const body = (await response.json().catch(() => null)) as
        | (CulqiErrorBody & { id?: string })
        | null;

      // Errores 4xx (tarjeta rechazada, cvc inválido, fondos insuficientes): abortar inmediatamente
      if (response.status >= 400 && response.status < 500) {
        throw new AbortError(
          body?.user_message ||
            body?.merchant_message ||
            `Culqi rechazó el cargo (${response.status}).`,
        );
      }

      // Errores 5xx o respuestas sin ID: reintentar
      if (!response.ok || !body?.id) {
        throw new Error(
          body?.user_message ||
            body?.merchant_message ||
            `Fallo transitorio de Culqi (${response.status}).`,
        );
      }

      return body.id;
    },
    {
      retries: options.retries ?? 2,
      minTimeout: 1000,
      factor: 2,
      onFailedAttempt: (error) => {
        logger.warn("Falló un intento de cargo en Culqi", {
          orderId: input.orderId,
          attempt: error.attemptNumber,
          retriesLeft: error.retriesLeft,
          cause: error.error.message,
        });
      },
    },
  );
}

export interface CulqiRefundInput {
  chargeId: string;
  amountCents: number;
  reason?: string;
}

/**
 * Emite una devolución / reembolso total o parcial en Culqi.
 * Aplica retroceso exponencial con p-retry ante fallos transitorios de red.
 */
export async function refundCulqiCharge(
  input: CulqiRefundInput,
): Promise<string> {
  if (!env.CULQI_SECRET_KEY) {
    throw new AbortError(
      "Falta CULQI_SECRET_KEY en el servidor para procesar reembolsos.",
    );
  }

  return pRetry(
    async (attemptNumber) => {
      let response: Response;
      try {
        response = await fetch("https://api.culqi.com/v2/refunds", {
          method: "POST",
          signal: AbortSignal.timeout(10000),
          headers: {
            Authorization: `Bearer ${env.CULQI_SECRET_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            charge_id: input.chargeId,
            reason: input.reason || "solicitud_comprador",
            amount: input.amountCents,
          }),
        });
      } catch (networkError) {
        throw new Error(
          `Fallo de conexión al reembolsar en Culqi (intento ${attemptNumber}): ${
            networkError instanceof Error
              ? networkError.message
              : "Error de red"
          }`,
        );
      }

      const body = (await response.json().catch(() => null)) as
        | (CulqiErrorBody & { id?: string })
        | null;

      if (response.status >= 400 && response.status < 500) {
        throw new AbortError(
          body?.user_message ||
            body?.merchant_message ||
            `Culqi rechazó el reembolso (${response.status}).`,
        );
      }

      if (!response.ok || !body?.id) {
        throw new Error(
          body?.user_message ||
            body?.merchant_message ||
            `Fallo transitorio al reembolsar en Culqi (${response.status}).`,
        );
      }

      return body.id;
    },
    {
      retries: 2,
      minTimeout: 1000,
      factor: 2,
      onFailedAttempt: (error) => {
        logger.warn("Reintentando reembolso en Culqi por fallo transitorio", {
          chargeId: input.chargeId,
          attempt: error.attemptNumber,
          retriesLeft: error.retriesLeft,
          cause: error.error.message,
        });
      },
    },
  );
}

