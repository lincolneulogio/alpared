"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FileText, Handshake, HeartHandshake, Leaf, MapPin, Truck } from "lucide-react";
import { useBannerImage, useSiteSnapshot } from "@/lib/site/use-site";

/** Diferenciales institucionales publicados en el CMS. */
export function ContactBenefits() {
  const { content } = useSiteSnapshot();
  const icons = [Truck, FileText, Leaf, HeartHandshake];

  return (
    <section className="border-y border-[#eef0ec] bg-white dark:bg-card dark:border-[#304036]" aria-label="Por qué contactarnos">
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {content.aboutFeatures.map(({ title, subtitle }, index) => {
          const Icon = icons[index % icons.length];
          return (
            <div key={`${title}-${index}`} className="flex items-start gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eef3ec]">
                <Icon size={21} className="text-primary" />
              </span>
              <span>
                <span className="block text-[13.5px] font-bold text-[#17251c]">{title}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-[#66736a]">{subtitle}</span>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Banner de visita conectado a la configuración y los compromisos del sitio. */
export function ContactBanner() {
  const { settings, content } = useSiteSnapshot();
  const { image, alt: bannerAlt } = useBannerImage("Contacto · Visítanos");
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`;
  const featureIcons = [MapPin, Leaf, Handshake, HeartHandshake];

  return (
    <section className="relative overflow-hidden bg-[#0e3a25]" aria-label={`Visita ${settings.storeName}`}>
      <div className="absolute inset-0">
        <Image
          src={image}
          alt={bannerAlt ?? settings.storeName}
          unoptimized={image.startsWith("https://")}
          fill
          sizes="100vw"
          className="object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0e3a25] via-[#0e3a25]/70 to-transparent" />
      </div>
      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-[440px]">
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            Atención personalizada
          </p>
          <h2 className="mt-2 font-heading text-[26px] font-bold text-white sm:text-[30px]">
            {content.visitTitle}
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-white/75">{content.visitDescription}</p>
          <Link
            href={mapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/40 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-white/15"
          >
            <MapPin size={15} />
            Ver ubicación
            <ArrowRight size={14} />
          </Link>
        </div>
        <ul className="grid justify-items-center gap-6 text-center sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {content.impactItems.map(({ title, subtitle }, index) => {
            const Icon = featureIcons[index % featureIcons.length];
            return (
              <li key={`${title}-${index}`} className="mx-auto w-full max-w-[180px] text-center">
                <Icon size={30} className="mx-auto text-white/90" strokeWidth={1.5} />
                <p className="mt-2 text-[12.5px] font-bold text-white">{title}</p>
                <p className="mt-0.5 text-[11.5px] text-white/65">{subtitle}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
