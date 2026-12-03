"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Award, Leaf, Sprout, Users } from "lucide-react";
import { SectionEyebrow } from "./shared/SectionHeading";
import { useBannerImage, useSiteSnapshot } from "@/lib/site/use-site";

export function AboutSection() {
  const { content } = useSiteSnapshot();
  const mainImage = useBannerImage("Inicio · Sobre AlpaRed 1").image;
  const featureIcons = [Sprout, Award, Leaf, Users];
  const aboutImage = useBannerImage("Inicio · Sobre AlpaRed 2").image;
  return (
    <section className="bg-[#faf8f1] py-14 lg:py-20 dark:bg-background" aria-label="Sobre AlpaRed">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 sm:px-6 md:grid-cols-2 md:gap-8 lg:grid-cols-[1.1fr_1fr_0.7fr] lg:gap-12">
        {/* Izquierda: collage */}
        <div className="relative mb-6 grid grid-cols-1 gap-2 min-[420px]:grid-cols-[1.25fr_1fr] min-[420px]:gap-3 lg:mb-0">
          <div className="relative aspect-[4/3.4] overflow-hidden rounded-xl shadow-md">
            <Image
              src={mainImage}
              alt={content.aboutTitle}
              unoptimized={mainImage.startsWith("https://")}
              fill
              sizes="(max-width: 1024px) 60vw, 400px"
              className="object-cover"
            />

          </div>
          <div className="relative aspect-[4/3.4] overflow-hidden rounded-xl shadow-md">
            <Image
              src={aboutImage}
              alt={content.aboutTitle}
              unoptimized={aboutImage.startsWith("https://")}
              fill
              sizes="(max-width: 1024px) 40vw, 300px"
              className="object-cover"
            />
          </div>
          {/* Badge flotante */}
          <div className="absolute -bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-lg bg-white px-4 py-2.5 shadow-lg lg:left-auto lg:right-6 lg:translate-x-0 dark:bg-card">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
              <Sprout size={18} className="text-primary dark:text-[#78c895]" />
            </span>
            <span className="text-[12.5px] leading-tight">
              <span className="block font-semibold text-[#17251c] dark:text-[#e8efe9]">Del Ande</span>
              <span className="block text-[#66736a] dark:text-[#a4b0a7]">a todo el Perú</span>
            </span>
          </div>
        </div>

        {/* Centro: texto */}
        <div>
          <SectionEyebrow>Sobre AlpaRed</SectionEyebrow>
          <h2 className="mt-2 font-heading text-[28px] leading-tight font-bold text-primary sm:text-[32px] dark:text-[#78c895]">
            {content.aboutTitle}
          </h2>
          <p className="mt-4 text-[13.5px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">{content.history}</p>
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">{content.mission}</p>
          <Link
            href="/nosotros"
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Conoce más sobre nosotros
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* Derecha: lista de diferenciales */}
        <ul className="divide-y divide-[#e5e8e3] border-t border-b border-[#e5e8e3] dark:border-[#304036] dark:divide-[#304036]">
          {content.aboutFeatures.map(({ title, subtitle }, index) => {
            const Icon = featureIcons[index % featureIcons.length];
            return (
            <li key={title + subtitle} className="flex items-center gap-3 py-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e5e8e3] bg-white dark:bg-card dark:border-[#304036]">
                <Icon size={18} className="text-primary dark:text-[#78c895]" />
              </span>
              <span className="text-[13px] leading-snug">
                <span className="block font-bold text-[#17251c] dark:text-[#e8efe9]">{title}</span>
                <span className="block text-[#66736a] dark:text-[#a4b0a7]">{subtitle}</span>
              </span>
            </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
