"use client";

import Image from "next/image";
import { Dna, HandCoins, Leaf, Sprout } from "lucide-react";
import { useBannerImage, useSiteSnapshot } from "@/lib/site/use-site";

/** Esencia: texto + 4 tarjetas con foto. */
export function NuestraEsencia() {
  const { content } = useSiteSnapshot();
  const essenceIcons = [Sprout, Dna, Leaf, HandCoins];
  const essenceImages = [
    useBannerImage("Nosotros · Esencia 1").image,
    useBannerImage("Nosotros · Esencia 2").image,
    useBannerImage("Nosotros · Esencia 3").image,
    useBannerImage("Nosotros · Esencia 4").image,
  ];

  return (
    <section id="nuestra-esencia" className="scroll-mt-24 bg-white dark:bg-card" aria-label="Nuestra esencia">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[280px_1fr]">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            Nuestra esencia
          </p>
          <h2 className="mt-2 font-heading text-[28px] leading-tight font-bold text-primary dark:text-[#78c895]">
            {content.essenceTitle}
          </h2>
          <p className="mt-4 text-[13px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">{content.essenceDescription}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {content.essenceCards.map(({ title, subtitle }, index) => {
            const Icon = essenceIcons[index % essenceIcons.length];
            return (
            <article
              key={`${title}-${index}`}
              className="group overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)] transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={essenceImages[index % essenceImages.length]}
                  alt={title}
                  unoptimized={essenceImages[index % essenceImages.length].startsWith("https://")}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 25vw, 280px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex items-start gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
                  <Icon size={18} className="text-primary dark:text-[#78c895]" />
                </span>
                <span>
                  <span className="block text-[13.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{title}</span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-[#66736a] dark:text-[#a4b0a7]">{subtitle}</span>
                </span>
              </div>
            </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
