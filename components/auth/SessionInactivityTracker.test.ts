import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  env: {
    NEXT_PUBLIC_APP_URL: "https://alpared.pe",
  },
}));

import {
  INACTIVITY_TIMEOUT_MS,
  WARNING_BEFORE_TIMEOUT_MS,
  CHECK_INTERVAL_MS,
  ACTIVITY_STORAGE_KEY,
} from "./SessionInactivityTracker";

describe("SessionInactivityTracker Config & Policies", () => {
  it("establece la ventana de inactividad estricta en exactamente 30 minutos", () => {
    expect(INACTIVITY_TIMEOUT_MS).toBe(30 * 60 * 1000); // 1,800,000 ms
    expect(INACTIVITY_TIMEOUT_MS / 1000 / 60).toBe(30);
  });

  it("configura la alerta preventiva a los 28 minutos (2 minutos antes)", () => {
    expect(WARNING_BEFORE_TIMEOUT_MS).toBe(2 * 60 * 1000); // 120,000 ms
    const warningTriggerAt = INACTIVITY_TIMEOUT_MS - WARNING_BEFORE_TIMEOUT_MS;
    expect(warningTriggerAt / 1000 / 60).toBe(28);
  });

  it("ejecuta chequeos frecuentes cada 10 segundos", () => {
    expect(CHECK_INTERVAL_MS).toBe(10_000);
  });

  it("utiliza una clave dedicada para sincronización multi-pestaña", () => {
    expect(ACTIVITY_STORAGE_KEY).toBe("alpared_last_activity_ts");
  });
});
