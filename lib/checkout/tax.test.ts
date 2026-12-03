import { describe, expect, it } from "vitest";

import { splitInclusiveIgv } from "@/lib/checkout/tax";

describe("splitInclusiveIgv", () => {
  it("desglosa un precio con IGV incluido", () => {
    const split = splitInclusiveIgv(11800);
    expect(split.baseCents + split.igvCents).toBe(11800);
    expect(split.igvCents).toBe(1800);
  });

  it("rechaza montos negativos", () => {
    expect(() => splitInclusiveIgv(-1)).toThrow(RangeError);
  });
});
