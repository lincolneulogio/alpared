"use client";

import { HeroEyebrow, HeroRule, HeroShell } from "@/components/common/HeroShell";
import { useBannerImage } from "@/lib/site/use-site";

/** Cabecera de Contacto. Usa el banner activo de "Contacto" como fondo. */
export function ContactoHero() {
  const { image, alt } = useBannerImage("Contacto");

  return (
    <HeroShell image={image} alt={alt ?? "Ovinos y camélidos de proveedores andinos verificados"} label="Contacto AlpaRed" size="xl">
      <HeroEyebrow>Contacto</HeroEyebrow>
      <h1 className="max-w-[560px] font-heading text-[30px] leading-[1.08] font-bold text-balance text-white sm:text-[44px] lg:text-[48px]">
        Hablemos sobre nuestro catálogo
      </h1>
      <HeroRule />
      <p className="mt-5 max-w-[500px] text-[14px] leading-relaxed text-white/85 sm:text-[15px]">
        Estamos aquí para resolver tus consultas, brindarte asesoría y atender
        tus pedidos de ovinos y camélidos. Trabajamos con
        proveedores seleccionados de los Andes peruanos.
      </p>
    </HeroShell>
  );
}
