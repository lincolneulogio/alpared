"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Box,
  Check,
  Headset,
  Info,
  Mail,
  Newspaper,
  Settings2,
  Star,
  Tag,
  Phone,
} from "lucide-react";
import { WhatsappIcon } from "@/components/cart";
import {
  AccountShell,
  NOTIFICATION_TABS,
  useAccount,
  type NotificationItem,
  type NotificationType,
} from "@/components/cuenta";
import { cn } from "@/lib/utils";
import { useSiteSnapshot } from "@/lib/site/use-site";

const TYPE_ICON: Record<NotificationType, typeof Box> = {
  pedidos: Box,
  promociones: Tag,
  novedades: Newspaper,
  fundo: Newspaper,
  sistema: Info,
};

const TYPE_BG: Record<NotificationType, string> = {
  pedidos: "bg-[#eef3ec] text-primary dark:bg-[#1b3427] dark:text-[#78c895]",
  promociones: "bg-pink-100 text-pink-600",
  novedades: "bg-amber-100 text-amber-600",
  fundo: "bg-green-100 text-green-700",
  sistema: "bg-indigo-100 text-indigo-600",
};

function NotificationRow({ item }: { item: NotificationItem }) {
  const { markRead } = useAccount();
  const Icon = TYPE_ICON[item.type];

  const body = (
    <>
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-11 sm:w-11", TYPE_BG[item.type])}>
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-bold sm:text-[13px]">{item.title}</span>
        <span className="block truncate text-[12px] text-[#66736a] dark:text-[#a4b0a7]">{item.text}</span>
      </span>

      <span className="hidden shrink-0 text-[11.5px] whitespace-nowrap text-[#66736a] min-[420px]:block dark:text-[#a4b0a7]">
        {item.date}
      </span>
      {item.unread ? <span aria-label="Sin leer" className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" /> : null}
    </>
  );

  const cls = "flex w-full items-center gap-2.5 rounded-xl px-2 py-3 text-left transition-colors hover:bg-[#faf8f1] sm:gap-3 sm:px-3 sm:py-3.5 dark:hover:bg-[#243229]";

  const href = item.orderId ? `/mi-cuenta/pedidos/${item.orderId}` : item.href;
  if (href) {
    return (
      <Link href={href} onClick={() => markRead(item.id)} className={cls}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => markRead(item.id)} className={cls}>
      {body}
    </button>
  );
}

export default function NotificacionesPage() {
  const { notifications, unreadCount, markAllRead, prefs, togglePref } = useAccount();
  const { settings, content } = useSiteSnapshot();
  const phoneDigits = settings.whatsapp.split("").filter((character) => character >= "0" && character <= "9").join("");
  const phoneLabel = content.contactPhone || settings.whatsapp;
  const email = content.contactEmail || settings.email;
  const [tab, setTab] = useState<NotificationType | "todas">("todas");

  const counts = useMemo(() => {
    const c: Record<string, number> = { todas: notifications.length };
    for (const n of notifications) c[n.type] = (c[n.type] ?? 0) + 1;
    return c;
  }, [notifications]);

  const visible = tab === "todas" ? notifications : notifications.filter((n) => n.type === tab);

  const prefMeta = [
    { id: "estado", icon: Box, title: "Estado de pedidos", text: "Recibe actualizaciones sobre tus compras." },
    { id: "promos", icon: Tag, title: "Promociones y ofertas", text: "Recibe avisos cuando se envíe una campaña." },
    { id: "nuevos", icon: Star, title: "Novedades del catálogo", text: "Recibe avisos cuando publiquemos nuevos ejemplares o productos." },
    { id: "fundo", icon: Newspaper, title: "Noticias de AlpaRed", text: "Recibe novedades y contenido de AlpaRed." },
  ];

  return (
    <AccountShell
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Mi cuenta", href: "/mi-cuenta" }, { label: "Notificaciones" }]}
      title="Notificaciones"
      subtitle="Mantente al día con el estado de tus pedidos y novedades importantes."
    >
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Todas las notificaciones">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2.5 font-heading text-[17px] font-bold">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eef3ec]">
                <Bell size={18} className="text-primary" />
              </span>
              Todas las notificaciones
            </h2>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#e5e8e3] px-3.5 py-2 text-[12px] font-bold hover:border-primary hover:text-primary disabled:opacity-40 sm:w-auto"
            >
              <Check size={14} />
              Marcar todas como leídas
            </button>
          </div>
          <p className="mt-1 text-[12px] text-[#66736a]">Revisa las actualizaciones sobre tus pedidos, promociones y novedades.</p>

          <div className="mt-4 flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Filtrar notificaciones">
            {NOTIFICATION_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-1.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors",
                  tab === t.id ? "bg-primary text-white" : "bg-[#f4f6f0] text-[#475467] hover:bg-[#e8f0ea]"
                )}
              >
                {t.label} ({counts[t.id] ?? 0})
              </button>
            ))}
          </div>

          <ul className="mt-2 divide-y divide-[#eef0ec]">
            {visible.map((n) => (
              <li key={n.id}>
                <NotificationRow item={n} />
              </li>
            ))}
          </ul>
          {visible.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[#66736a]">No hay notificaciones en esta categoría.</p>
          ) : null}
        </section>

        <div className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Preferencias de notificaciones">
            <h2 className="flex items-center gap-2 text-[13.5px] font-bold">
              <Settings2 size={16} className="text-primary" />
              Preferencias de notificaciones
            </h2>
            <p className="mt-0.5 text-[12px] text-[#66736a]">Elige qué tipo de notificaciones deseas recibir.</p>
            <ul className="mt-4 space-y-4">
              {prefMeta.map(({ id, icon: Icon, title, text }) => (
                <li key={id} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef3ec]">
                    <Icon size={16} className="text-primary" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-bold break-words">{title}</span>
                    <span className="block text-[11.5px] text-[#66736a]">{text}</span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!!prefs[id]}
                    aria-label={title}
                    onClick={() => togglePref(id)}
                    className={cn(
                      "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                      prefs[id] ? "bg-primary" : "bg-[#c9cfcb]"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                        prefs[id] ? "left-[22px]" : "left-0.5"
                      )}
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]" aria-label="Ayuda">
            <h2 className="flex items-center gap-2 text-[13px] font-bold">
              <Headset size={16} className="text-primary" />
              ¿Necesitas ayuda?
            </h2>
            <p className="mt-1 text-[12px] text-[#66736a]">
              Si tienes alguna consulta sobre una notificación, puedes contactarnos por WhatsApp, correo o teléfono.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <a
                href={`https://wa.me/${phoneDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-3.5 text-[13px] font-bold text-white hover:bg-primary-hover"
              >
                <WhatsappIcon size={15} />
                WhatsApp
              </a>
              <a
                href={`mailto:${email}`}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary/30 px-3 py-3.5 text-[13px] font-bold text-primary hover:bg-primary hover:text-white dark:text-[#78c895]"
              >
                <Mail size={14} />
                Enviar correo
              </a>
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">
              <span className="flex items-center gap-1">
                <Phone size={13} /> {phoneLabel}
              </span>
              <span className="flex items-center gap-1">
                <Mail size={13} /> {email}
              </span>
            </p>
          </section>
        </div>
      </div>
    </AccountShell>
  );
}
