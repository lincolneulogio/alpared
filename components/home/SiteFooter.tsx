"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { NAV_LINKS } from "./data";
import { useSiteSnapshot } from "@/lib/site/use-site";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function SiteFooter() {
  const { settings, content, categories } = useSiteSnapshot();
  const phoneDigits = settings.whatsapp.replace(/\D/g, "");
  const phoneLabel = content.contactPhone || `+${phoneDigits}`;
  const email = content.contactEmail || settings.email;

  return (
    <footer className="bg-[#0a2a1b] text-white/75" aria-label="Pie de página">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-2 lg:grid-cols-4">
        {/* Marca */}
        <div>
          <Link href="/" className="flex items-center gap-2.5" aria-label={`${settings.storeName} inicio` }>
            <BrandLogo size={40} />
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[17px] font-bold tracking-tight text-white">{settings.storeName}</span>
              <span className="text-[9px] font-bold tracking-[0.22em] text-accent uppercase">Comercio andino</span>
            </span>
          </Link>
          <p className="mt-4 max-w-[260px] text-[13px] leading-relaxed text-white/60">{content.mission}</p>
        </div>

        {/* Navegación */}
        <nav aria-label="Enlaces del sitio">
          <h3 className="text-[12px] font-bold tracking-[0.14em] text-white uppercase">Explora</h3>
          <ul className="mt-4 space-y-2.5 text-[13.5px]">
            {NAV_LINKS.filter(({ href }) => ["/", "/catalogo", "/nosotros", "/contacto"].includes(href)).map(({ label, href }) => (
              <li key={href + label}>
                <Link href={href} className="transition-colors hover:text-accent">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Categorías */}
        <nav aria-label="Categorías">
          <h3 className="text-[12px] font-bold tracking-[0.14em] text-white uppercase">Categorías</h3>
          <ul className="mt-4 space-y-2.5 text-[13.5px]">
            {categories.map(({ id, name, slug }) => (
              <li key={id}>
                <Link href={`/catalogo?categoria=${encodeURIComponent(slug)}`} className="transition-colors hover:text-accent">
                  {name}
                </Link>
              </li>
            ))}
            {categories.length === 0 ? <li className="text-white/50">Sin categorías activas</li> : null}
          </ul>
        </nav>

        {/* Contacto */}
        <div>
          <h3 className="text-[12px] font-bold tracking-[0.14em] text-white uppercase">Contacto</h3>
          <ul className="mt-4 space-y-3 text-[13px]">
            <li className="flex items-start gap-2.5">
              <MapPin size={15} className="mt-0.5 shrink-0 text-accent" />
              <span>{settings.address}</span>
            </li>
            <li>
              <a href={`tel:+${phoneDigits}`} className="flex items-center gap-2.5 transition-colors hover:text-accent">
                <Phone size={15} className="shrink-0 text-accent" />
                {phoneLabel}
              </a>
            </li>
            <li>
              <a href={`mailto:${email}`} className="flex min-w-0 items-center gap-2.5 transition-colors hover:text-accent">
                <Mail size={15} className="shrink-0 text-accent" />
                <span className="min-w-0 break-all">{email}</span>
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-[12px] text-white/45 sm:flex-row sm:px-6 sm:text-left">
          <p>© {new Date().getFullYear()} {settings.storeName}. Todos los derechos reservados.</p>
          <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1" aria-label="Enlaces legales">
            <Link href="/terminos" className="transition-colors hover:text-accent">
              Términos y condiciones
            </Link>
            <Link href="/privacidad" className="transition-colors hover:text-accent">
              Política de privacidad
            </Link>
            <Link href="/preguntas-frecuentes" className="transition-colors hover:text-accent">
              Preguntas frecuentes
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
