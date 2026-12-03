/**
 * Peticiones del panel a las rutas internas /api/admin desde el navegador.
 * Un único flujo: fetch → JSON → error del servidor (`{ error }`) o mensaje de respaldo.
 */
export class HttpError extends Error {}

type WriteMethod = "POST" | "PATCH" | "PUT" | "DELETE";

export const noStore: RequestInit = { cache: "no-store" };

export function jsonInit(method: WriteMethod, body: unknown): RequestInit {
  return { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
}

function serverError(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("error" in body)) return null;
  return typeof body.error === "string" ? body.error : null;
}

export async function requestJson<T>(url: string, init: RequestInit, fallback: string): Promise<T> {
  const response = await fetch(url, init);
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new HttpError(serverError(body) ?? fallback);
  // Las rutas /api/admin son internas: su forma la fija el tipo T que pide el llamador.
  return body as T;
}

/** GET sin caché. */
export function adminGet<T>(url: string, fallback: string): Promise<T> {
  return requestJson<T>(url, noStore, fallback);
}

/** Escritura con cuerpo JSON opcional. */
export function adminSend<T>(url: string, method: WriteMethod, fallback: string, body?: unknown): Promise<T> {
  return requestJson<T>(url, body === undefined ? { method } : jsonInit(method, body), fallback);
}

export function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}
