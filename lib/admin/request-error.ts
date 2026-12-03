import { HTTPError } from "ky";
import { readApiError } from "@/lib/http";

/** Mensaje para el usuario: error de la API si hubo respuesta HTTP, o de conexión. */
export async function requestErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (error instanceof HTTPError) return readApiError(error, fallback);
  return "No se pudo conectar con el servidor.";
}
