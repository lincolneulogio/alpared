import { describe, expect, it } from "vitest";
import { depositDeadline, depositDeadlineAction, type DepositDeadlineOrder } from "./deposit-deadline";

const confirmedAt = new Date("2026-12-01T10:00:00Z");
const at = (hours: number) => new Date(confirmedAt.getTime() + hours * 3_600_000);
const order: DepositDeadlineOrder = {
  status: "pendiente", paymentStatus: "pendiente", sourcingStatus: "confirmado", paymentMethod: "yape",
  paymentReference: null, cardAttemptStatus: null, sourcingConfirmedAt: confirmedAt, depositRemindersSent: 0,
};

describe("plazo del adelanto", () => {
  it("no hace nada durante las primeras 24 horas", () => {
    expect(depositDeadlineAction(order, at(23.9))).toEqual({ kind: "none" });
  });

  it("envía el primer recordatorio a las 24 h y el segundo a las 48 h, una sola vez cada uno", () => {
    expect(depositDeadlineAction(order, at(24))).toEqual({ kind: "remind", reminder: 1, hoursLeft: 48 });
    expect(depositDeadlineAction({ ...order, depositRemindersSent: 1 }, at(30))).toEqual({ kind: "none" });
    expect(depositDeadlineAction({ ...order, depositRemindersSent: 1 }, at(48.5))).toEqual({ kind: "remind", reminder: 2, hoursLeft: 24 });
    expect(depositDeadlineAction({ ...order, depositRemindersSent: 2 }, at(60))).toEqual({ kind: "none" });
  });

  it("tras una caída envía solo el recordatorio vigente", () => {
    expect(depositDeadlineAction(order, at(50))).toEqual({ kind: "remind", reminder: 2, hoursLeft: 22 });
  });

  it("vence a las 72 horas", () => {
    expect(depositDeadlineAction({ ...order, depositRemindersSent: 2 }, at(72))).toEqual({ kind: "expire" });
    expect(depositDeadlineAction(order, at(100))).toEqual({ kind: "expire" });
  });

  it("no corre si el cliente informó el pago, hay un cobro con tarjeta o paga en efectivo", () => {
    for (const changes of [
      { paymentReference: "OP-1" }, { cardAttemptStatus: "revision" }, { paymentMethod: "efectivo" },
      { paymentStatus: "confirmado" }, { status: "cancelado" }, { sourcingStatus: "pendiente" }, { sourcingConfirmedAt: null },
    ]) {
      expect(depositDeadlineAction({ ...order, ...changes }, at(100))).toEqual({ kind: "none" });
    }
  });

  it("calcula la fecha límite", () => {
    expect(depositDeadline(confirmedAt).toISOString()).toBe("2026-12-04T10:00:00.000Z");
  });
});
