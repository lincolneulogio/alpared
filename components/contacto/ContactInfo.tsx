"use client";

import { ArrowRight } from "lucide-react";
import { CONTACT_CHANNELS } from "./data";
import { useSiteSnapshot } from "@/lib/site/use-site";

/** Información de contacto + mapa + foto. */
export function ContactInfo() {
  const { settings, content } = useSiteSnapshot();
  const phoneDigits = settings.whatsapp.replace(/\D/g, "");
  const phone = content.contactPhone || `+${phoneDigits}`;
  const email = content.contactEmail || settings.email;
  const channels = CONTACT_CHANNELS.map((channel) => {
    if (channel.title === "Teléfono / WhatsApp") {
      return {
        ...channel,
        value: phone,
        note: "Consultas sobre ejemplares, productos, disponibilidad y envíos.",
        href: `https://wa.me/${phoneDigits}?text=${encodeURIComponent("Hola, quisiera información sobre su catálogo.")}`,
      };
    }
    if (channel.title === "Correo electrónico") {
      return { ...channel, value: email, note: "Canal directo para consultas y cotizaciones.", href: `mailto:${email}` };
    }
    if (channel.title === "Dirección") return { ...channel, value: settings.storeName, note: settings.address };
    if (channel.title === "Horario de atención") {
      return { ...channel, value: content.contactHours, note: "Consulta disponibilidad por WhatsApp." };
    }
    return channel;
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
          Información de contacto
        </p>
        <h2 className="mt-1.5 font-heading text-[24px] font-bold text-primary">Estamos para ayudarte</h2>
        <p className="mt-1 text-[12.5px] text-[#66736a]">
          Puedes comunicarte con nosotros por cualquiera de estos medios; respondemos en nuestro horario de atención.
        </p>
      </div>

      <ul className="space-y-4">
        {channels.map(({ icon: Icon, title, value, note, href, actionLabel }) => (
          <li key={title} className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-start min-[420px]:gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary">
              <Icon size={19} className="text-white" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-[#17251c]">{title}</p>
              <p className="break-all text-[13px] font-semibold text-[#17251c]">{value}</p>
              <p className="text-[12px] text-[#66736a]">{note}</p>
            </div>
            {href && actionLabel ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-primary-hover min-[420px]:mt-0 min-[420px]:w-auto min-[420px]:shrink-0"
              >
                {actionLabel}
                <ArrowRight size={13} />
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
