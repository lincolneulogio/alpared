/** Respuesta JSON que los navegadores y proxies no deben cachear. */
export function jsonNoStore(body: unknown, init: { status?: number } = {}): Response {
  return Response.json(body, { ...init, headers: { "Cache-Control": "no-store" } });
}
