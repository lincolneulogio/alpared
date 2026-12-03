"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useSiteSnapshot } from "@/lib/site/use-site";

/** CTA de cotización para reproductores. */
export function OvinosCTA() {
  const { settings } = useSiteSnapshot();
  return (
    <section className="bg-white pb-14 lg:pb-20 dark:bg-card" aria-label="Cotiza tus reproductores">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl">
          <Image
            src="/images/auth-hero.jpg"
            alt="Rebaño de ovinos al atardecer"
            fill
            sizes="(max-width: 1024px) 100vw, 1200px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0e3a25]/95 via-[#0e3a25]/80 to-[#0e3a25]/30" />
          <div className="relative flex flex-col items-start gap-4 px-6 py-10 sm:px-10 lg:px-14">
            <p className="text-[11px] font-bold tracking-[0.18em] text-accent uppercase">
              Asesoría genética incluida
            </p>
            <h2 className="max-w-[480px] font-heading text-[26px] leading-tight font-bold text-white sm:text-[32px]">
              ¿Buscas mejorar tu hato? Te ayudamos a elegir
            </h2>
            <p className="max-w-[440px] text-[13.5px] leading-relaxed text-white/80">
              Cuéntanos tu objetivo —carne, reproducción o mejora genética— y te
              recomendamos el reproductor o lote ideal.
            </p>
            <div className="mt-1 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
              <Link
                href="/contacto"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-[13.5px] font-bold text-[#3d2b00] transition-colors hover:bg-accent-hover hover:text-white sm:w-auto"
              >
                Solicitar cotización
                <ArrowRight size={15} />
              </Link>
              <a
                href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/40 bg-white/10 px-5 py-2.5 text-[13.5px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:w-auto"
              >
                <MessageCircle size={15} />
                WhatsApp directo
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
