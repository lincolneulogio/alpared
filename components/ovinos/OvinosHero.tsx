import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { OVINOS_TRUST_ITEMS } from "./data";

/** Cabecera de Ovinos: breadcrumb + título + badges de confianza. */
export function OvinosHero() {
  return (
    <section className="relative" aria-label="Ovinos AlpaRed">
      <div className="absolute inset-0">
        <Image
          src="/images/auth-hero.jpg"
          alt="Ovinos AlpaRed seleccionados de proveedores verificados"
          fill
          priority
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-8 sm:pb-10">
        <nav aria-label="Miga de pan" className="mb-3 flex items-center gap-1.5 text-[12.5px] font-medium">
          <Link href="/" className="text-accent hover:underline">
            Inicio
          </Link>
          <ChevronRight size={13} className="text-white/60" />
          <span aria-current="page" className="text-white/85">
            Ovinos
          </span>
        </nav>

        <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
          <span aria-hidden className="h-px w-6 bg-accent" />
          AlpaRed | Proveedores seleccionados de los Andes
        </p>
        <h1 className="max-w-[560px] font-heading text-[26px] leading-tight font-bold text-balance text-white sm:text-[40px]">
          Ovinos de alta calidad genética
        </h1>
        <p className="mt-2 max-w-[500px] text-[14px] leading-relaxed text-white/85">
          Ovinos Corriedale, Hampshire Down y reproductores de proveedores seleccionados
          de los Andes, con ficha detallada y disponibilidad confirmada antes de tu pago.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="#catalogo-ovinos"
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-[13.5px] font-bold text-[#3d2b00] shadow-lg transition-colors hover:bg-accent-hover hover:text-white sm:w-auto"
          >
            Ver ejemplares
            <ArrowRight size={15} />
          </Link>
          <Link
            href="/contacto"
            className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/40 bg-white/5 px-5 py-2.5 text-[13.5px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15 sm:w-auto"
          >
            Cotizar reproductores
          </Link>
        </div>

        <ul className="mt-8 grid max-w-3xl grid-cols-1 gap-x-6 gap-y-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {OVINOS_TRUST_ITEMS.map(({ icon: Icon, title, subtitle }) => (
            <li key={title + subtitle} className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0e3a25]/80">
                <Icon size={16} className="text-accent" />
              </span>
              <span className="text-[12px] leading-snug text-white">
                <span className="block font-semibold">{title}</span>
                <span className="block text-white/75">{subtitle}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
