import "server-only";

import { logger } from "@/lib/logger";
import { isAuthorizedCronRequest } from "./cron-auth";

/** Envuelve una tarea programada: exige CRON_SECRET, registra el resultado y no expone errores internos. */
export function cronRoute<T>(name: string, job: () => Promise<T>) {
  return async function POST(request: Request): Promise<Response> {
    if (!isAuthorizedCronRequest(request)) {
      return Response.json({ error: "No autorizado" }, { status: 401 });
    }
    const startedAt = Date.now();
    try {
      const result = await job();
      logger.info(`Tarea programada ${name} completada`, { job: name, durationMs: Date.now() - startedAt, result: JSON.stringify(result) });
      return Response.json({ ok: true, result }, { headers: { "Cache-Control": "no-store" } });
    } catch (cause) {
      logger.error(`Falló la tarea programada ${name}`, { job: name, cause: cause instanceof Error ? cause.message : String(cause) });
      return Response.json({ error: "La tarea falló" }, { status: 500 });
    }
  };
}
