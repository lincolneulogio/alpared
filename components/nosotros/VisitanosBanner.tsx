"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { useBannerImage, useSiteSnapshot } from "@/lib/site/use-site";

/** Banner de ubicación con tarjeta de contacto. */
export function VisitanosBanner() {
  const { settings, content } = useSiteSnapshot();
  const { image, alt: bannerAlt } = useBannerImage("Nosotros · Visítanos");
  const phone = content.contactPhone || `+${settings.whatsapp.replace(/\D/g, "")}`;
  const phoneDigits = phone.replace(/\D/g, "");
  const email = content.contactEmail || settings.email;
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`;

  return (
    <section className="relative overflow-hidden" aria-label="Nuestra ubicación">
      <div className="absolute inset-0">
        <Image
          src={image}
          alt={bannerAlt ?? settings.storeName}
          unoptimized={image.startsWith("https://")}
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-[460px]">
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            Nuestra ubicación
          </p>
          <h2 className="mt-2 font-heading text-[26px] leading-tight font-bold text-white sm:text-[30px]">
            {content.visitTitle}
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-white/80">{content.visitDescription}</p>
          <Link
            href={mapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/40 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-white/15"
          >
            <MapPin size={15} />
            Ubicación en Google Maps
            <ArrowRight size={14} />
          </Link>
        </div>

        <address className="w-full max-w-sm rounded-xl bg-[#0e3a25]/95 p-6 text-[13px] leading-relaxed text-white/85 not-italic shadow-xl backdrop-blur-sm md:max-w-md lg:max-w-sm">
          <p className="font-heading text-[16px] font-bold text-white">{settings.storeName}</p>
          <p className="mt-3 flex items-start gap-2.5">
            <MapPin size={15} className="mt-0.5 shrink-0 text-accent" />
            {settings.address}
          </p>
          <p className="mt-2.5 flex items-center gap-2.5">
            <Phone size={15} className="shrink-0 text-accent" />
            <a href={`tel:+${phoneDigits}`} className="hover:text-accent">{phone}</a>
          </p>
          <p className="mt-2.5 flex min-w-0 items-center gap-2.5">
            <Mail size={15} className="shrink-0 text-accent" />
            <a href={`mailto:${email}`} className="min-w-0 break-all hover:text-accent">{email}</a>
          </p>
        </address>
      </div>
    </section>
  );
}
