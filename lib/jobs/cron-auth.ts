import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

import { env } from "@/lib/env";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** true si la petición trae el `CRON_SECRET` configurado. Sin secreto configurado, nada pasa (deny by default). */
export function isAuthorizedCronRequest(request: Request, secret: string | undefined = env.CRON_SECRET): boolean {
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  // Se comparan resúmenes de igual longitud para no filtrar información por el tiempo de respuesta.
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}
