"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HeartHandshake, Leaf, MapPin, Mountain, Users } from "lucide-react";
import { useBannerImage, useSiteSnapshot } from "@/lib/site/use-site";

/** Quiénes somos: texto + foto con pin + diferenciales + hitos. */
export function QuienesSomos() {
  const { content, settings } = useSiteSnapshot();
  const aboutIcons = [Mountain, Leaf, HeartHandshake, Users];
  const aboutImage = useBannerImage("Nosotros · Quiénes somos").image;
  return (
    <section className="bg-[#faf8f1] dark:bg-muted" aria-label="Quiénes somos">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[0.9fr_1.1fr_0.8fr]">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            Quiénes somos
          </p>
          <h2 className="mt-2 font-heading text-[28px] leading-tight font-bold text-primary dark:text-[#78c895]">
            {settings.storeName}
          </h2>
          <p className="mt-4 text-[13px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">{content.history}</p>
          <p className="mt-3 text-[13px] leading-relaxed text-[#475467] dark:text-[#a4b0a7]">{content.mission}</p>
          <Link
            href="#nuestra-esencia"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-primary-hover"
          >
            Conoce nuestra historia
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="relative aspect-[16/10] overflow-hidden rounded-xl shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
          <Image
            src={aboutImage}
            alt={content.aboutTitle}
            unoptimized={aboutImage.startsWith("https://")}
            fill
            sizes="(max-width: 1024px) 100vw, 480px"
            className="object-cover"
          />
          <div className="absolute right-3 bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] min-w-0 items-center gap-2.5 rounded-lg bg-white px-3.5 py-2.5 shadow-lg dark:bg-card">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
              <MapPin size={15} className="text-primary dark:text-[#78c895]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-bold text-[#17251c] dark:text-[#e8efe9]">{settings.storeName}</span>
              <span className="block truncate text-[11px] leading-tight text-[#66736a] dark:text-[#a4b0a7]">{settings.address}</span>
            </span>
          </div>
        </div>

        <ul className="space-y-4 md:col-span-2 lg:col-span-1 lg:grid lg:grid-cols-1 sm:grid sm:grid-cols-3 sm:gap-4 sm:space-y-0 lg:space-y-4">
          {content.aboutFeatures.map(({ title, subtitle }, index) => {
            const Icon = aboutIcons[index % aboutIcons.length];
            return (
              <li key={`${title}-${index}`} className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary">
                  <Icon size={19} className="text-white" />
                </span>
                <span>
                  <span className="block text-[13.5px] font-bold text-[#17251c]">{title}</span>
                  <span className="block text-[12px] text-[#66736a]">{subtitle}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Hitos */}
      <div className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6">
        <ol className="grid gap-4 sm:grid-cols-3">
          {content.aboutMilestones.map((milestone) => (
            <li key={`${milestone.year}-${milestone.title}`} className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
              <p className="font-heading text-[22px] font-bold text-accent">{milestone.year}</p>
              <p className="mt-1 text-[13.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{milestone.title}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#66736a] dark:text-[#a4b0a7]">{milestone.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
