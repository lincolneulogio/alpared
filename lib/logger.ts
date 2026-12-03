import pino, { type Logger } from "pino";
import pretty from "pino-pretty";

export type LogFields = Record<string, unknown>;

const isDev = process.env.NODE_ENV !== "production";

/**
 * Instancia central de Pino configurada para Next.js:
 * - En desarrollo: Flujo legible con pino-pretty (colores, timestamps, sin pid/hostname ruidosos).
 * - En producción: Salida JSON pura de alto rendimiento con timestamps ISO para Datadog / CloudWatch / Better Stack.
 */
export const pinoLogger: Logger = isDev
  ? pino(
      {
        level: process.env.LOG_LEVEL || "debug",
        timestamp: pino.stdTimeFunctions.isoTime,
      },
      pretty({
        colorize: true,
        ignore: "pid,hostname",
        translateTime: "SYS:HH:MM:ss.l",
      })
    )
  : pino({
      level: process.env.LOG_LEVEL || "info",
      timestamp: pino.stdTimeFunctions.isoTime,
    });

/**
 * Adaptador estructurado que soporta tanto la firma ligera del proyecto:
 * `logger.info("mensaje", { orderId, userId, latencyMs })`
 * como la firma estándar de Pino:
 * `logger.info({ orderId, userId, latencyMs }, "mensaje")`
 */
export const logger = {
  info(arg1: string | LogFields, arg2?: string | LogFields) {
    if (typeof arg1 === "string") {
      const fields = (arg2 as LogFields) ?? {};
      pinoLogger.info(fields, arg1);
    } else {
      pinoLogger.info(arg1, arg2 as string);
    }
  },

  warn(arg1: string | LogFields, arg2?: string | LogFields) {
    if (typeof arg1 === "string") {
      const fields = (arg2 as LogFields) ?? {};
      pinoLogger.warn(fields, arg1);
    } else {
      pinoLogger.warn(arg1, arg2 as string);
    }
  },

  error(arg1: string | LogFields, arg2?: string | LogFields) {
    if (typeof arg1 === "string") {
      const fields = (arg2 as LogFields) ?? {};
      pinoLogger.error(fields, arg1);
    } else {
      pinoLogger.error(arg1, arg2 as string);
    }
  },

  debug(arg1: string | LogFields, arg2?: string | LogFields) {
    if (typeof arg1 === "string") {
      const fields = (arg2 as LogFields) ?? {};
      pinoLogger.debug(fields, arg1);
    } else {
      pinoLogger.debug(arg1, arg2 as string);
    }
  },

  /**
   * Crea un sub-logger contextual con campos persistidos
   * (ideal para asociar un `requestId`, `userId` u `orderId` durante todo un request).
   */
  child(bindings: LogFields) {
    return pinoLogger.child(bindings);
  },
};
