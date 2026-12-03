"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, ChevronDown, Send } from "lucide-react";
import { CONTACT_SUBJECTS } from "./data";

const inputClass =
  "w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 text-[13px] text-[#17251c] placeholder:text-[#929b94] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none dark:bg-input dark:text-[#e8efe9] dark:border-[#304036] dark:placeholder:text-[#a4b0a7]";

function Field({ label, required, children, htmlFor }: { label: string; required?: boolean; children: React.ReactNode; htmlFor: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">
        {label} {required ? <span className="text-red-500 dark:text-red-400" aria-hidden>*</span> : null}
      </label>
      {children}
    </div>
  );
}

/** Formulario de contacto con validación y estado de éxito. */
export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          subject: formData.get("subject"),
          message: formData.get("message"),
          website: formData.get("website"),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(typeof result?.error === "string" ? result.error : "No pudimos enviar tu mensaje. Inténtalo de nuevo.");
        return;
      }
      setSent(true);
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="flex h-full min-h-72 flex-col items-center justify-center gap-3 rounded-xl bg-white p-8 text-center shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
        <CheckCircle2 size={44} className="text-[#1a7f4b] dark:text-[#78c895]" />
        <p className="font-heading text-[20px] font-bold text-[#17251c] dark:text-[#e8efe9]">¡Mensaje recibido!</p>
        <p className="max-w-[300px] text-[13px] text-[#66736a] dark:text-[#a4b0a7]">
          Gracias por escribirnos. Registramos tu consulta y te responderemos a la brevedad, en menos de 24 horas.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-1 text-[13px] font-semibold text-primary hover:underline dark:text-[#78c895]"
        >
          Enviar otro mensaje
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white p-6 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:p-7 dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
      <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
        Envíanos un mensaje
      </p>
      <h2 className="mt-1.5 font-heading text-[24px] font-bold text-primary dark:text-[#78c895]">Formulario de contacto</h2>
      <p className="mt-1 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">Completa el formulario y te responderemos a la brevedad.</p>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        <div aria-hidden="true" className="absolute left-[-10000px] h-px w-px overflow-hidden">
          <label htmlFor="contact-website">Deja este campo vacío</label>
          <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombres y apellidos" required htmlFor="contact-name">
            <input id="contact-name" name="name" required autoComplete="name" placeholder="Tu nombre completo" className={inputClass} />
          </Field>
          <Field label="Correo electrónico" required htmlFor="contact-email">
            <input id="contact-email" name="email" type="email" required autoComplete="email" placeholder="tu@email.com" className={inputClass} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Teléfono" htmlFor="contact-phone">
            <input id="contact-phone" name="phone" type="tel" autoComplete="tel" placeholder="Ej. 987 654 321" className={inputClass} />
          </Field>
          <Field label="Asunto" required htmlFor="contact-subject">
            <div className="relative">
              <select id="contact-subject" name="subject" required defaultValue="" className={`${inputClass} appearance-none pr-9`}>
                <option value="" disabled>
                  Selecciona un asunto
                </option>
                {CONTACT_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a]" />
            </div>
          </Field>
        </div>
        <Field label="Mensaje" required htmlFor="contact-message">
          <textarea
            id="contact-message"
            name="message"
            required
            rows={4}
            placeholder="Cuéntanos en qué podemos ayudarte..."
            className={`${inputClass} resize-none`}
          />
        </Field>
        {error ? <p role="alert" className="text-[12.5px] font-medium text-red-700">{error}</p> : null}
        <button
          type="submit"
          disabled={sending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          <Send size={15} />
          {sending ? "Enviando..." : "Enviar mensaje"}
        </button>
      </form>
    </div>
  );
}
