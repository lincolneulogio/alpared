"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ChevronRight, Clock3, HelpCircle, Info, SendHorizontal, ShoppingBag, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface WhatsAppMessage {
  id: string;
  label: string;
  text: string;
}

interface WhatsAppChatProps {
  phoneNumber: string;
  companyName?: string;
  messages?: WhatsAppMessage[];
}

const DEFAULT_MESSAGES: WhatsAppMessage[] = [
  { id: "greeting", label: "Quiero hacer un pedido", text: "Hola, tengo interés en el catálogo de AlpaRed" },
  { id: "product", label: "Consultar sobre un ejemplar o producto", text: "Tengo una duda sobre un ejemplar o producto del catálogo" },
  { id: "general", label: "Información general", text: "Quisiera recibir más información sobre AlpaRed" },
];

const MESSAGE_ICONS: Record<string, typeof ShoppingBag> = {
  greeting: ShoppingBag,
  product: HelpCircle,
  general: Info,
};

/** Logotipo oficial de WhatsApp. */
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

export function WhatsAppChat({ phoneNumber, companyName = "AlpaRed", messages = DEFAULT_MESSAGES }: WhatsAppChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstOptionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    firstOptionRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const sendMessage = (text: string) => {
    const message = text.trim();
    if (!message) return;
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    setDraft("");
    setIsOpen(false);
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {isOpen && (
        <section
          id={panelId}
          role="dialog"
          aria-label={`Chatear con ${companyName} por WhatsApp`}
          className="w-[calc(100vw-2rem)] max-w-[22rem] origin-bottom-right animate-in fade-in zoom-in-95 slide-in-from-bottom-2 overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.06] shadow-[0_24px_60px_-12px_rgba(16,41,28,0.35)] duration-200 dark:bg-[#141d18] dark:ring-white/10"
        >
          {/* Encabezado */}
          <header className="flex items-center gap-3 bg-[#0f3b24] px-4 py-3 text-white">
            <BrandLogo size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold leading-tight">{companyName}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[12px] text-white/75">
                <Clock3 size={12} aria-hidden /> Normalmente responde en minutos
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar chat"
              className="rounded-full p-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
            >
              <X size={18} />
            </button>
          </header>

          {/* Conversación */}
          <div className="bg-[#efeae2] px-4 py-4 dark:bg-[#0e1511]">
            <div className="relative max-w-[88%] rounded-lg rounded-tl-none bg-white px-3 py-2 text-[13px] leading-relaxed text-[#1f2a23] shadow-sm dark:bg-[#1f2b24] dark:text-[#e8efe9]">
              <p className="font-semibold text-[#164b2d] dark:text-[#78c895]">{companyName}</p>
              <p>¡Hola! 👋 Gracias por visitarnos. Cuéntanos qué necesitas y te ayudamos con tu pedido, precios o disponibilidad.</p>
            </div>
          </div>

          {/* Temas sugeridos */}
          <div className="px-4 pt-4 pb-3">
            <p className="mb-2 text-[11px] font-semibold tracking-wider text-[#66736a] uppercase dark:text-[#a4b0a7]">Elige un tema</p>
            <ul className="space-y-1.5">
              {messages.map((message, index) => {
                const Icon = MESSAGE_ICONS[message.id] ?? WhatsAppIcon;
                return (
                  <li key={message.id}>
                    <button
                      ref={index === 0 ? firstOptionRef : undefined}
                      type="button"
                      onClick={() => sendMessage(message.text)}
                      className="group flex w-full items-center gap-3 rounded-xl border border-[#e7ebe5] px-3 py-2.5 text-left transition-colors hover:border-[#164b2d]/30 hover:bg-[#f3f7f2] focus-visible:ring-2 focus-visible:ring-[#164b2d]/40 focus-visible:outline-none dark:border-white/10 dark:hover:bg-white/5"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eaf2ec] text-[#164b2d] dark:bg-[#78c895]/10 dark:text-[#78c895]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 text-[13.5px] font-medium text-[#17251c] dark:text-[#e8efe9]">{message.label}</span>
                      <ChevronRight size={16} className="shrink-0 text-[#9aa59d] transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Mensaje propio */}
          <form noValidate
            className="flex items-end gap-2 border-t border-[#eef0ec] px-4 py-3 dark:border-white/10"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage(draft);
            }}
          >
            <label htmlFor={`${panelId}-message`} className="sr-only">Escribe tu mensaje</label>
            <textarea
              id={`${panelId}-message`}
              rows={1}
              maxLength={1000}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage(draft);
                }
              }}
              placeholder="Escribe tu mensaje…"
              className="max-h-24 min-h-10 flex-1 resize-none rounded-xl border border-[#e2e6e0] bg-[#f8faf7] px-3 py-2.5 text-[13.5px] text-[#17251c] placeholder:text-[#9aa59d] focus:border-[#164b2d]/50 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0e1511] dark:text-white"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Enviar por WhatsApp"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white transition-colors hover:bg-[#1ebe5b] focus-visible:ring-2 focus-visible:ring-[#25d366]/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-[#c9d3cc] dark:disabled:bg-white/15"
            >
              <SendHorizontal size={17} />
            </button>
          </form>

          <p className="flex items-center justify-center gap-1.5 bg-[#f8faf7] px-4 py-2 text-[11.5px] text-[#66736a] dark:bg-[#0e1511] dark:text-[#a4b0a7]">
            <WhatsAppIcon className="h-3.5 w-3.5 text-[#25d366]" /> Se abrirá WhatsApp para continuar la conversación
          </p>
        </section>
      )}

      {/* Botón flotante */}
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-label={isOpen ? "Cerrar chat de WhatsApp" : "Chatear por WhatsApp"}
        className={cn(
          "flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_10px_30px_-6px_rgba(16,41,28,0.45)] transition-all duration-200 hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-[#25d366]/40 focus-visible:outline-none sm:h-[3.75rem] sm:w-[3.75rem]",
          isOpen ? "bg-[#164b2d] hover:bg-[#10291c]" : "bg-[#25d366] hover:bg-[#1ebe5b]",
        )}
      >
        {isOpen ? <X size={24} /> : <WhatsAppIcon className="h-7 w-7" />}
      </button>
    </div>
  );
}
