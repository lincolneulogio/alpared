"use client";

import { ChevronRight, Truck } from "lucide-react";
import { useSiteSnapshot } from "@/lib/site/use-site";

export function AssuranceSidebar() {
  const { settings } = useSiteSnapshot();
  const whatsapp = settings.whatsapp.replace(/\D/g, "");

  return (
    <div className="space-y-2">
      <details className="group rounded-xl border border-[#eef0ec] bg-white px-4 py-3 open:shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:border-[#304036]">
        <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
            <Truck size={17} className="text-primary dark:text-[#78c895]" />
          </span>
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">Entrega coordinada</span>
            <span className="block text-[12px] text-[#66736a] dark:text-[#a4b0a7]">
              Flete incluido en el precio
            </span>
          </span>
          <ChevronRight size={15} className="shrink-0 text-[#929b94] transition-transform group-open:rotate-90" />
        </summary>
        <ul className="space-y-2 pt-3 text-[12px] leading-relaxed text-[#475467] sm:pl-12">
          <li>Confirmaremos la disponibilidad y las condiciones de entrega antes de solicitar el pago.</li>
        </ul>
      </details>

      <a
        href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola, necesito información sobre los envíos de ${settings.storeName}.`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="block rounded-xl border border-[#eef0ec] bg-white px-4 py-3 text-[12.5px] font-semibold text-primary hover:bg-[#f4f6f0] dark:bg-card dark:text-[#78c895] dark:border-[#304036] dark:hover:bg-[#243229]"
      >
        ¿Tienes dudas? Escríbenos por WhatsApp
      </a>
    </div>
  );
}
