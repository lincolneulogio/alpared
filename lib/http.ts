/**
 * Cliente HTTP tipado con ky v2.
 * Úsalo en lugar de fetch/axios para todas las llamadas a APIs internas o externas.
 *
 * @example
 *   import { api } from "@/lib/http";
 *   const data = await api.get("products").json<Product[]>();
 *
 * Para rutas Next.js (futuras app/api/):
 *   const data = await api.get("products").json<Product[]>();
 *   // → GET /api/products
 *
 * NOTA: ky v2 usa `prefix` en lugar de `prefixUrl` (v1).
 */
import ky, { HTTPError } from "ky";
import type { BeforeRequestState, AfterResponseState } from "ky";
import { env } from "@/lib/env";

function apiErrorMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("error" in body)) return null;
  return typeof body.error === "string" ? body.error : null;
}

export async function readApiError(error: unknown, fallback: string): Promise<string> {
  // ky v2 ya consumió el body al crear el HTTPError: error.response.json()
  // siempre falla. El body parseado está en error.data.
  if (error instanceof HTTPError) return apiErrorMessage(error.data) ?? fallback;
  return fallback;
}

/**
 * En el navegador se usa el mismo origen de la página: así las llamadas
 * llevan la cookie de sesión también en previews y dominios alternativos.
 * En el servidor se usa la URL configurada (ya normalizada sin barra final).
 */
function apiOrigin(): string {
  if (typeof window !== "undefined") return window.location.origin;
  return env.NEXT_PUBLIC_APP_URL;
}

export const api = ky.create({
  /**
   * ky v2: usa `prefix` (antes `prefixUrl`).
   * Apunta a /api/* de la misma app Next.js.
   */
  prefix: `${apiOrigin()}/api`,

  /** Timeout razonable para desarrollo */
  timeout: 15_000,

  /** Reintentos automáticos en errores de red (no en 4xx/5xx) */
  retry: {
    limit: 2,
    methods: ["get"],
    statusCodes: [408, 429, 502, 503, 504],
  },

  hooks: {
    beforeRequest: [
      ({ request }: BeforeRequestState) => {
        // Aquí puedes agregar headers de autenticación cuando integres Better Auth:
        // const token = getAuthToken();
        // if (token) request.headers.set("Authorization", `Bearer ${token}`);
        void request;
      },
    ],
    beforeError: [
      // Usa el mensaje que devuelve la API ({ error: "..." }) como mensaje del
      // error, para que los toasts muestren el motivo real y no
      // "Request failed with status code 400…".
      ({ error }) => {
        if (error instanceof HTTPError) {
          const message = apiErrorMessage(error.data);
          if (message) error.message = message;
        }
        return error;
      },
    ],
    afterResponse: [
      ({ response }: AfterResponseState) => {
        // Log de errores en desarrollo
        if (!response.ok && process.env.NODE_ENV === "development") {
          console.warn(`[api] ${response.status} ${response.url}`);
        }
      },
    ],
  },
});

/**
 * Cliente para APIs externas (sin prefix).
 * Útil para servicios de terceros, webhooks, etc.
 */
export const externalApi = ky.create({
  timeout: 30_000,
  retry: { limit: 1, methods: ["get"] },
});
