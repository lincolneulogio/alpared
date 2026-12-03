"use client";

import Link from "next/link";
import { FileText } from "lucide-react";

interface ContactActionsProps {
  whatsappHref: string;
  productName: string;
}

function WhatsappIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.5 14.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.1 4.49.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.04 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.83 9.83 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.89 9.88M20.5 3.49A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.44-8.41" />
    </svg>
  );
}

/** Actions para contacto rápido (WhatsApp) y cotización formal. */
export function ContactActions({ whatsappHref, productName }: ContactActionsProps) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
      {/* WhatsApp: Rápido y casual */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        title={`Contactar por WhatsApp - Respuesta típica en ~5 minutos sobre ${productName}`}
        className="group flex items-center justify-center gap-2 rounded-lg border border-green-600/50 bg-gradient-to-b from-green-50 to-green-100 px-3 py-3 text-center text-[11.5px] leading-snug font-bold text-green-700 transition-all hover:border-green-600 hover:shadow-md active:scale-95 sm:text-[12px] dark:from-green-950 dark:to-green-900 dark:text-green-300 dark:hover:border-green-500 dark:hover:shadow-lg"
      >
        <WhatsappIcon />
        <div className="flex flex-col items-center">
          <span>WhatsApp</span>
          <span className="text-[9px] font-normal opacity-70">~5 min</span>
        </div>
      </a>

      {/* Cotización: Formal y detallada */}
      <Link
        href="/contacto"
        title={`Solicitar cotización formal sobre ${productName} - Respuesta en 1-2 horas laborales`}
        className="group flex items-center justify-center gap-2 rounded-lg border border-amber-600/50 bg-gradient-to-b from-amber-50 to-amber-100 px-3 py-3 text-center text-[11.5px] leading-snug font-bold text-amber-700 transition-all hover:border-amber-600 hover:shadow-md active:scale-95 sm:text-[12px] dark:from-amber-950 dark:to-amber-900 dark:text-amber-300 dark:hover:border-amber-500 dark:hover:shadow-lg"
      >
        <FileText size={14} className="shrink-0" />
        <div className="flex flex-col items-center">
          <span>Cotización</span>
          <span className="text-[9px] font-normal opacity-70">1-2 h</span>
        </div>
      </Link>
    </div>
  );
}
