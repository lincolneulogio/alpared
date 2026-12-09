import { describe, expect, it } from "vitest";

import { countByStage, pipelineStage, type PipelineOrder } from "./pipeline";

const base: PipelineOrder = {
  status: "pendiente", paymentStatus: "pendiente", sourcingStatus: "pendiente", paymentReference: null,
  deposit: 100, balanceStatus: "pendiente", lines: [{ supplierPurchasedAt: null, supplierBalancePaidAt: null }],
};
const paid = { ...base, sourcingStatus: "confirmado" as const, paymentStatus: "confirmado", status: "confirmado" };

describe("etapa operativa", () => {
  it("sigue el flujograma del plan de negocios", () => {
    expect(pipelineStage(base)).toBe("por-confirmar");
    expect(pipelineStage({ ...base, sourcingStatus: "confirmado" })).toBe("adelanto-pendiente");
    expect(pipelineStage({ ...base, sourcingStatus: "confirmado", paymentReference: "OP" })).toBe("adelanto-por-verificar");
    expect(pipelineStage(paid)).toBe("anticipo-productor");
    const advanced = { ...paid, lines: [{ supplierPurchasedAt: "x", supplierBalancePaidAt: null }] };
    expect(pipelineStage(advanced)).toBe("preparacion");
    expect(pipelineStage({ ...advanced, status: "en-camino" })).toBe("en-transporte");
    expect(pipelineStage({ ...advanced, status: "en-camino", balanceStatus: "confirmado" })).toBe("saldo-productor");
    expect(pipelineStage({ ...advanced, status: "entregado", balanceStatus: "confirmado", lines: [{ supplierPurchasedAt: "x", supplierBalancePaidAt: "y" }] })).toBe("cerrado");
    expect(pipelineStage({ ...base, status: "cancelado" })).toBe("cancelado");
  });

  it("cuenta pedidos por etapa", () => {
    expect(countByStage([base, base, paid])).toMatchObject({ "por-confirmar": 2, "anticipo-productor": 1, cerrado: 0 });
  });
});
