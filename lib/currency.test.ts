import { describe, expect, it } from "vitest";

import { centsFromSoles, formatChartSoles, solesFromCents } from "@/lib/currency";

describe("centsFromSoles", () => {
  it("convierte soles a céntimos", () => {
    expect(centsFromSoles(10)).toBe(1000);
    expect(centsFromSoles(10.5)).toBe(1050);
    expect(solesFromCents(centsFromSoles(10))).toBe(10);
  });

  it("rechaza montos inválidos", () => {
    expect(() => centsFromSoles(-1)).toThrow(RangeError);
    expect(() => centsFromSoles(Number.NaN)).toThrow(RangeError);
  });
});

describe("formatChartSoles", () => {
  it("muestra soles por debajo de mil y miles a partir de ahí", () => {
    expect(formatChartSoles(90)).toBe("S/\u00a090");
    expect(formatChartSoles(90.5)).toBe("S/\u00a090.50");
    expect(formatChartSoles(1500)).toBe("S/\u00a01.5\u00a0mil");
    expect(formatChartSoles(12_000)).toBe("S/\u00a012\u00a0mil");
  });
});
