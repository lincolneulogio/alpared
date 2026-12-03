"use client";

import { useId, useState, type FormEvent } from "react";
import Image from "next/image";
import { ArrowRight, Mail, Mountain } from "lucide-react";

import { useBannerImage } from "@/lib/site/use-site";

/** Banda beige de newsletter: texto + formulario + tarjeta con propósito. */
export function NewsletterCTA() {
  const newsletterImage = useBannerImage("Newsletter").image;
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const inputId = useId();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(typeof result?.error === "string" ? result.error : "No pudimos completar la suscripción. Inténtalo de nuevo.");
        return;
      }
      setDone(true);
    } catch {
      setError("No pudimos conectar con el servicio. Inténtalo nuevamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="bg-[#f4f1e4] dark:bg-[#141e18]" aria-label="Suscripción a novedades">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)_auto]">
        <div className="min-w-0">
          <h2 className="font-heading text-[20px] font-bold text-[#17251c] dark:text-[#e8efe9]">Recibe nuestras novedades</h2>
          <p className="mt-1 max-w-[420px] text-[12.5px] leading-relaxed text-[#66736a] dark:text-[#a4b0a7]">
            Sé el primero en conocer nuevos ejemplares y productos, promociones y contenido sobre la tradición andina y nuestros proveedores.
          </p>
        </div>

        <div className="min-w-0">
          {done ? (
            <p role="status" className="rounded-lg bg-primary px-5 py-3 text-center text-[13.5px] font-semibold text-white">
              ¡Gracias por suscribirte! Tu correo quedó registrado para recibir novedades.
            </p>
          ) : (
            <form className="flex items-center gap-3" onSubmit={handleSubmit}>
              <label htmlFor={inputId} className="sr-only">
                Tu correo electrónico
              </label>
              <div className="relative min-w-0 flex-1">
                <Mail size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94] dark:text-[#a4b0a7]" />
                <input
                  id={inputId}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  placeholder="Tu correo electrónico"
                  className="w-full rounded-lg border border-[#e5e8e3] bg-white py-3 pr-3 pl-9 text-[13px] placeholder:text-[#929b94] focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none dark:bg-card dark:border-[#304036] dark:placeholder:text-[#a4b0a7]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-5 py-3 text-[13px] font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
              >
                {submitting ? "Guardando..." : "Suscribirme"}
                <ArrowRight size={14} />
              </button>
            </form>
          )}
          {error ? <p role="alert" className="mt-2 text-[12.5px] font-medium text-red-700">{error}</p> : null}
        </div>

        <div className="relative hidden h-28 w-full overflow-hidden rounded-xl sm:block lg:w-80 lg:justify-self-end">
          <Image
            src={newsletterImage}
            alt="Rebaño andino al atardecer"
            fill
            unoptimized={newsletterImage.startsWith("https://")}
            sizes="320px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0e3a25]/85 to-[#0e3a25]/30" />
          <p className="absolute inset-0 flex items-center gap-2.5 px-4 text-[14px] leading-tight font-bold text-white">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
              <Mountain size={16} className="text-accent" />
            </span>
            Ovinos y camélidos con propósito
          </p>
        </div>
      </div>
    </section>
  );
}
