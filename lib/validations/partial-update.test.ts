import { describe, expect, it } from "vitest";
import { z } from "zod";

import { onlyProvided } from "@/lib/validations/partial-update";

const schema = z.object({
  name: z.string(),
  sortOrder: z.number().default(0),
  isActive: z.boolean().default(true),
});

describe("onlyProvided", () => {
  it("no aplica valores por defecto a campos que no se enviaron", () => {
    const body = { isActive: false };
    const parsed = schema.partial().parse(body);
    expect(parsed).toEqual({ sortOrder: 0, isActive: false });
    expect(onlyProvided(parsed, body)).toEqual({ isActive: false });
  });

  it("conserva los campos enviados ya validados", () => {
    const body = { name: "  Ovinos ", sortOrder: 3 };
    const parsed = schema.extend({ name: z.string().trim() }).partial().parse(body);
    expect(onlyProvided(parsed, body)).toEqual({ name: "Ovinos", sortOrder: 3 });
  });
});
