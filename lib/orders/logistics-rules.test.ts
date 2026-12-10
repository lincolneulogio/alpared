import { describe, expect, it } from "vitest";

import { assertLogisticsCostEditable, limaMonthOf } from "./logistics-rules";

describe("limaMonthOf", () => {
  it("usa la hora de Lima (UTC-5)", () => {
    expect(limaMonthOf(new Date("2026-12-01T04:59:00Z"))).toBe("2026-11");
    expect(limaMonthOf(new Date("2026-12-01T05:00:00Z"))).toBe("2026-12");
  });
});

describe("assertLogisticsCostEditable", () => {
  const now = new Date("2026-12-10T15:00:00Z");

  it("permite corregir el flete de pedidos sin pagar o del mes en curso", () => {
    expect(() => assertLogisticsCostEditable(null, now)).not.toThrow();
    expect(() => assertLogisticsCostEditable(new Date("2026-12-01T05:00:00Z"), now)).not.toThrow();
  });

  it("bloquea el flete de pedidos de un mes ya cerrado", () => {
    expect(() => assertLogisticsCostEditable(new Date("2026-12-01T04:59:00Z"), now)).toThrow("mes ya cerrado");
  });
});
