import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { OVINO_BREEDS } from "./data";
import { SectionEyebrow } from "@/components/home";

/** Líneas genéticas: tarjetas reutilizables por raza. */
export function BreedSection() {
  return (
    <section className="bg-white py-14 lg:py-20 dark:bg-background" aria-label="Líneas genéticas">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <SectionEyebrow>Nuestras líneas</SectionEyebrow>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-heading text-[28px] font-bold text-primary sm:text-[32px] dark:text-[#78c895]">
            Genética probada en altura
          </h2>
          <Link
            href="/catalogo"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary transition-colors hover:text-accent-hover dark:text-[#78c895]"
          >
            Ver catálogo completo
            <ArrowRight size={15} className="text-accent" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {OVINO_BREEDS.map((breed) => (
            <article
              key={breed.id}
              className="group flex flex-col overflow-hidden rounded-xl bg-[#faf8f1] shadow-[0_1px_8px_rgba(0,0,0,0.08)] transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:bg-muted dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]"
            >
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image
                  src={breed.imageSrc}
                  alt={breed.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute top-2.5 left-2.5 rounded-md bg-primary px-2 py-1 text-[11px] font-bold text-white shadow-sm">
                  {breed.tagline}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-heading text-[18px] font-bold text-[#17251c] dark:text-[#e8efe9]">{breed.name}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">{breed.description}</p>
                <ul className="mt-3 space-y-1.5">
                  {breed.traits.map((trait) => (
                    <li key={trait} className="flex items-center gap-2 text-[12.5px] text-[#344054] dark:text-[#e8efe9]">
                      <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <Check size={11} className="text-primary dark:text-[#78c895]" />
                      </span>
                      {trait}
                    </li>
                  ))}
                </ul>
                <Link
                  href={breed.href}
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary transition-colors hover:text-accent-hover dark:text-[#78c895]"
                >
                  Ver ejemplares
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
