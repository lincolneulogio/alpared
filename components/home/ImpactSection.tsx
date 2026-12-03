"use client";

import { HeartHandshake, Leaf, Mountain, Users } from "lucide-react";
import { SectionEyebrow } from "./shared/SectionHeading";
import { useSiteSnapshot } from "@/lib/site/use-site";

export function ImpactSection() {
  const { content } = useSiteSnapshot();
  const icons = [Leaf, HeartHandshake, Users, Mountain];
  return (
    <section className="bg-[#0e3a25] py-12 lg:py-16" aria-label="Nuestro compromiso">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:gap-12">
        <div className="shrink-0 lg:w-[300px]">
          <SectionEyebrow>{content.impactSubtitle || "Nuestro compromiso"}</SectionEyebrow>
          <h2 className="mt-2 font-heading text-[24px] leading-tight font-bold text-white sm:text-[28px] lg:text-[30px]">
            {content.impactTitle}
          </h2>
        </div>
        <dl className="grid flex-1 grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {content.impactItems.map(({ title, subtitle }, index) => {
            const Icon = icons[index % icons.length];
            return (
            <div key={title} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10">
                <Icon size={18} className="text-accent" />
              </span>
              <span>
                <dt className="text-[13px] font-bold text-white">{title}</dt>
                <dd className="mt-0.5 text-[12px] leading-snug text-white/65">{subtitle}</dd>
              </span>
            </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
