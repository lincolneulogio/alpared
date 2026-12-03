import Image from "next/image";
import { CAMELIDO_FEATURES } from "./data";
import { SectionEyebrow } from "@/components/home";

/** Manejo de camélidos: imagen + lista de prácticas. */
export function CamelidosFeatures() {
  return (
    <section className="bg-white py-14 lg:py-20 dark:bg-background" aria-label="Manejo de camélidos">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lg">
          <Image
            src="/images/auth-hero.jpg"
            alt="Camélidos AlpaRed de proveedores seleccionados"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute right-4 bottom-4 left-4 rounded-lg max-w-[calc(100%-2rem)] sm:right-auto bg-[#0e3a25]/90 px-4 py-3 backdrop-blur-sm">
            <p className="text-[11px] font-bold tracking-[0.14em] text-accent uppercase">Ficha por ejemplar</p>
            <p className="text-[13px] font-semibold text-white">Raza, edad y sanidad registradas</p>
          </div>
        </div>

        <div>
          <SectionEyebrow>Compra informada</SectionEyebrow>
          <h2 className="mt-2 font-heading text-[28px] leading-tight font-bold text-primary sm:text-[32px] dark:text-[#78c895]">
            Elige con información clara
          </h2>
          <p className="mt-3 max-w-[480px] text-[14px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">
            Cada ejemplar se publica con su ficha y, cuando los tiene, sus
            certificados. Si necesitas más datos, los pedimos al proveedor antes de tu pago.
          </p>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2">
            {CAMELIDO_FEATURES.map(({ icon: Icon, title, subtitle }) => (
              <li key={title} className="flex items-start gap-3 rounded-xl bg-[#faf8f1] p-4 dark:bg-muted">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Icon size={18} className="text-primary dark:text-[#78c895]" />
                </span>
                <span>
                  <span className="block text-[13.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{title}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-[#66736a] dark:text-[#a4b0a7]">{subtitle}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
