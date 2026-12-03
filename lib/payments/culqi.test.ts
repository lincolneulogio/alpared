import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/lib/env", () => ({
  env: {
    CULQI_SECRET_KEY: "sk_test_1234567890",
    NEXT_PUBLIC_CULQI_PUBLIC_KEY: "pk_test_1234567890",
  },
}));

describe("p-retry con Pasarela de Pagos (Culqi)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("no reintenta errores de cliente 4xx (fondos insuficientes) gracias a AbortError", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 402,
      json: async () => ({ user_message: "Fondos insuficientes en la tarjeta" }),
    });

    globalThis.fetch = fetchMock;

    const { createCulqiCharge } = await import("./culqi");

    await expect(
      createCulqiCharge({
        amountCents: 5000,
        email: "cliente@alpared.pe",
        token: "tok_test_123",
        description: "Pedido AR-100",
        orderId: "ord_100",
        firstName: "María",
        lastName: "Quispe",
        address: "Av. Los Andes 123",
        city: "Huancayo",
        phone: "987654321",
      })
    ).rejects.toThrow("Fondos insuficientes");

    // Debe llamarse EXACTAMENTE 1 vez, sin reintentos innecesarios
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reintenta con éxito tras un fallo transitorio de red 502/503", async () => {
    let callCount = 0;
    const fetchMock = vi.fn().mockImplementation(async () => {
      callCount++;
      if (callCount === 1) {
        // Primer intento: simula microcorte o error transitorio de red
        throw new Error("Conexión reseteada por el servidor (502 Bad Gateway)");
      }
      // Segundo intento: responde exitosamente
      return {
        ok: true,
        status: 200,
        json: async () => ({ id: "chr_test_success_999" }),
      };
    });

    globalThis.fetch = fetchMock;

    const { createCulqiCharge } = await import("./culqi");

    const chargeId = await createCulqiCharge({
      amountCents: 12000,
      email: "cliente2@alpared.pe",
      token: "tok_test_456",
      description: "Pedido AR-200",
      orderId: "ord_200",
      firstName: "Raúl",
      lastName: "Flores",
      address: "Jr. Huancavelica 45",
      city: "Tarma",
      phone: "951234567",
    });

    expect(chargeId).toBe("chr_test_success_999");
    // Se ejecutó 2 veces: intento inicial falló, segundo intento tuvo éxito
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("no reintenta un cargo cuando se solicita conciliación de resultados ambiguos", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("timeout"));
    globalThis.fetch = fetchMock;
    const { createCulqiCharge } = await import("./culqi");
    await expect(createCulqiCharge({
      amountCents: 7000000, email: "cliente@alpared.pe", token: "tok_test_123",
      description: "Pedido", orderId: "ord_200", firstName: "Cliente", lastName: "Prueba",
      address: "Dirección", city: "Huayllay", phone: "987654321",
    }, { retries: 0 })).rejects.toThrow("timeout");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("consulta un cargo exitoso sin reembolsos para conciliar", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => ({
        object: "charge", id: "chr_test_123", amount: 7000000, current_amount: 7000000,
        amount_refunded: 0, currency: "PEN", response_code: "venta_exitosa", state: "Exitosa",
        metadata: { order_id: "ord_200" },
      }),
    });
    globalThis.fetch = fetchMock;
    const { getCulqiChargeForReconciliation } = await import("./culqi");
    const charge = await getCulqiChargeForReconciliation("chr_test_123");
    expect(charge.metadata.order_id).toBe("ord_200");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.culqi.com/v2/charges/chr_test_123",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("rechaza un cargo reembolsado o con respuesta incompleta", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => ({
        object: "charge", id: "chr_test_123", amount: 7000000, current_amount: 6999000,
        amount_refunded: 1000, currency: "PEN", response_code: "venta_exitosa", state: "Exitosa",
        metadata: { order_id: "ord_200" },
      }),
    });
    globalThis.fetch = fetchMock;
    const { getCulqiChargeForReconciliation } = await import("./culqi");
    await expect(getCulqiChargeForReconciliation("chr_test_123")).rejects.toThrow("sin reembolsos");
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: "chr_test_123" }) });
    await expect(getCulqiChargeForReconciliation("chr_test_123")).rejects.toThrow("verificable");
  });

  it("procesa un reembolso con éxito mediante refundCulqiCharge", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: "ref_test_abc123" }),
    });

    globalThis.fetch = fetchMock;

    const { refundCulqiCharge } = await import("./culqi");

    const refundId = await refundCulqiCharge({
      chargeId: "chr_test_123",
      amountCents: 5000,
      reason: "Stock agotado al confirmar pedido",
    });

    expect(refundId).toBe("ref_test_abc123");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.culqi.com/v2/refunds");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body as string)).toEqual({
      charge_id: "chr_test_123",
      reason: "Stock agotado al confirmar pedido",
      amount: 5000,
    });
  });

  it("no reintenta errores 4xx al reembolsar (reembolso inválido o no permitido)", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ user_message: "El cargo ya fue devuelto previamente" }),
    });

    globalThis.fetch = fetchMock;

    const { refundCulqiCharge } = await import("./culqi");

    await expect(
      refundCulqiCharge({
        chargeId: "chr_test_duplicate",
        amountCents: 5000,
      })
    ).rejects.toThrow("El cargo ya fue devuelto previamente");

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

