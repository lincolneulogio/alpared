import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ sendEmail: vi.fn(), createHtml: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ env: { NEXT_PUBLIC_APP_URL: "https://example.com" } }));
vi.mock("@/lib/email", () => ({ sendEmail: state.sendEmail, createAuthEmailHtml: state.createHtml }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));

beforeEach(() => {
  state.sendEmail.mockReset();
  state.createHtml.mockReset().mockResolvedValue("<p>Pedido</p>");
});

describe("correo de pago", () => {
  it("no anuncia un comprobante fiscal para pedidos de abastecimiento", async () => {
    const { sendPaymentResultEmail } = await import("./customer-mail");
    await sendPaymentResultEmail({
      number: "AL-1",
      buyerName: "Cliente",
      buyerEmail: "cliente@example.com",
      totalCents: 35000,
      paymentStatus: "confirmado",
      isSourcingOrder: true,
    });
    expect(state.sendEmail).toHaveBeenCalledWith(expect.objectContaining({
      text: expect.stringContaining("Puedes consultar su estado"),
    }));
    expect(state.sendEmail.mock.calls[0][0].text).not.toContain("comprobante");
  });
});
