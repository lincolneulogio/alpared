import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fieldErrors, firstIssueMessage } from "./errors";

const schema = z.object({
  name: z.string().trim().min(2).max(10),
  email: z.union([z.literal(""), z.email()]),
  password: z.string().min(1),
  items: z.array(z.object({ qty: z.number().int().positive() })).min(1),
  termsAccepted: z.literal(true),
  phone: z.string().min(7, "Teléfono personalizado"),
}).strict();

function messages(input: unknown): Record<string, string> {
  const parsed = schema.safeParse(input);
  if (parsed.success) throw new Error("expected failure");
  return fieldErrors(parsed.error);
}

describe("spanish validation messages", () => {
  it("reports missing fields with gender agreement", () => {
    const errors = messages({});
    expect(errors.name).toBe("El nombre es obligatorio.");
    expect(errors.password).toBe("La contraseña es obligatoria.");
    expect(errors.termsAccepted).toBe("Debes aceptar los términos.");
  });

  it("treats an empty string as missing even with a minimum length", () => {
    const parsed = z.object({ name: z.string().trim().min(2) }).safeParse({ name: "  " });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(firstIssueMessage(parsed.error)).toBe("El nombre es obligatorio.");
  });

  it("treats an empty choice as missing", () => {
    const parsed = z.object({ subject: z.enum(["a", "b"]) }).safeParse({ subject: "" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(firstIssueMessage(parsed.error)).toBe("El asunto es obligatorio.");
  });

  it("treats an empty email as missing", () => {
    const parsed = z.object({ email: z.email() }).safeParse({ email: "" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(firstIssueMessage(parsed.error)).toBe("El correo es obligatorio.");
  });

  it("describes length, format and numeric limits", () => {
    const errors = messages({
      name: "a", email: "x", password: "", items: [{ qty: 0 }], termsAccepted: true, phone: "1",
    });
    expect(errors.name).toBe("El nombre debe tener al menos 2 caracteres.");
    expect(errors.email).toBe("El correo es inválido: usa el formato nombre@dominio.com.");
    expect(errors.password).toBe("La contraseña es obligatoria.");
    expect(errors["items.0.qty"]).toBe("La cantidad debe ser mayor que 0.");
    expect(errors.phone).toBe("Teléfono personalizado");
  });

  it("returns the first issue as the main message", () => {
    const parsed = schema.safeParse({ name: "abcdefghijkl" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(firstIssueMessage(parsed.error)).toBe("El nombre no puede superar los 10 caracteres.");
  });
});
