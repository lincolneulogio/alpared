import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockResendSend = vi.fn();
const mockNodemailerSend = vi.fn();

vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: mockResendSend,
    };
  },
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: vi.fn().mockImplementation(() => ({
      sendMail: mockNodemailerSend,
    })),
  },
}));

describe("lib/email - email provider selection and delivery", () => {
  beforeEach(() => {
    vi.resetModules();
    mockResendSend.mockReset();
    mockNodemailerSend.mockReset();
  });

  it("utiliza Resend en producción con la API HTTPS", async () => {
    vi.doMock("@/lib/env", () => ({
      env: {
        NODE_ENV: "production",
        RESEND_API_KEY: "re_test_key_123",
        RESEND_FROM_EMAIL: "AlpaRed <no-reply@alpared.pe>",
        SMTP_HOST: undefined,
      },
    }));

    const { getEmailProvider, getFromAddress, sendEmail } = await import("@/lib/email");

    expect(getEmailProvider()).toBe("resend");
    expect(getFromAddress("resend")).toBe("AlpaRed <no-reply@alpared.pe>");

    mockResendSend.mockResolvedValueOnce({ data: { id: "resend_msg_1" }, error: null });

    await sendEmail({
      to: "cliente@example.com",
      subject: "Prueba Resend",
      text: "Texto de prueba",
      html: "<p>HTML de prueba</p>",
    });

    expect(mockResendSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "AlpaRed <no-reply@alpared.pe>",
        to: "cliente@example.com",
        subject: "Prueba Resend",
      })
    );
    expect(mockNodemailerSend).not.toHaveBeenCalled();
  });

  it("utiliza Mailtrap SMTP en desarrollo cuando existen credenciales SMTP", async () => {
    vi.doMock("@/lib/env", () => ({
      env: {
        NODE_ENV: "development",
        SMTP_HOST: "sandbox.smtp.mailtrap.io",
        SMTP_PORT: 2525,
        SMTP_USER: "user_test",
        SMTP_PASSWORD: "pwd_test",
        SMTP_FROM: "AlpaRed <no-reply@alpared.pe>",
        RESEND_API_KEY: undefined,
      },
    }));

    const { getEmailProvider, getFromAddress, sendEmail } = await import("@/lib/email");

    expect(getEmailProvider()).toBe("smtp");
    expect(getFromAddress("smtp")).toBe("AlpaRed <no-reply@alpared.pe>");

    mockNodemailerSend.mockResolvedValueOnce({ messageId: "smtp_msg_1" });

    await sendEmail({
      to: "dev@example.com",
      subject: "Prueba Mailtrap",
      text: "Texto Mailtrap",
      html: "<p>HTML Mailtrap</p>",
    });

    expect(mockNodemailerSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "AlpaRed <no-reply@alpared.pe>",
        to: "dev@example.com",
        subject: "Prueba Mailtrap",
      })
    );
    expect(mockResendSend).not.toHaveBeenCalled();
  });

  it("falla si Resend devuelve un error de API en producción", async () => {
    vi.doMock("@/lib/env", () => ({
      env: {
        NODE_ENV: "production",
        RESEND_API_KEY: "re_test_key_123",
        RESEND_FROM_EMAIL: "AlpaRed <no-reply@alpared.pe>",
      },
    }));

    const { sendEmail } = await import("@/lib/email");

    mockResendSend.mockResolvedValue({
      data: null,
      error: { name: "validation_error", message: "Domain not verified" },
    });

    await expect(
      sendEmail({
        to: "cliente@example.com",
        subject: "Fallo",
        text: "Error",
        html: "<p>Error</p>",
      })
    ).rejects.toThrow("Error en Resend API (validation_error): Domain not verified");
  });

  it("falla en producción si RESEND_API_KEY no está configurada", async () => {
    vi.doMock("@/lib/env", () => ({
      env: {
        NODE_ENV: "production",
        RESEND_API_KEY: undefined,
      },
    }));

    const { sendEmail } = await import("@/lib/email");

    await expect(
      sendEmail({
        to: "cliente@example.com",
        subject: "Sin clave",
        text: "Error",
        html: "<p>Error</p>",
      })
    ).rejects.toThrow("Falta configurar la variable de entorno RESEND_API_KEY");
  });
});
