import { describe, expect, it, vi } from "vitest";
import { logger, pinoLogger } from "./logger";

describe("Pino Structured Logger", () => {
  it("expone métodos estándar info, warn, error, debug y child", () => {
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.warn).toBe("function");
    expect(typeof logger.error).toBe("function");
    expect(typeof logger.debug).toBe("function");
    expect(typeof logger.child).toBe("function");
  });

  it("permite registrar eventos con metadata estructurada (userId, orderId, latencyMs)", () => {
    const infoSpy = vi.spyOn(pinoLogger, "info");

    logger.info("Pedido procesado con éxito", {
      userId: "usr_abc123",
      orderId: "AR-2026-001",
      latencyMs: 145,
    });

    expect(infoSpy).toHaveBeenCalledWith(
      {
        userId: "usr_abc123",
        orderId: "AR-2026-001",
        latencyMs: 145,
      },
      "Pedido procesado con éxito"
    );

    infoSpy.mockRestore();
  });

  it("crea child loggers contextuales con campos pre-asociados", () => {
    const childLogger = logger.child({ module: "checkout", workerId: "w1" });
    expect(childLogger).toBeDefined();
    expect(typeof childLogger.info).toBe("function");
  });
});
