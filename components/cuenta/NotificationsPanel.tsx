"use client";

import Link from "next/link";
import { ArrowRight, Bell } from "lucide-react";
import { useAccountNotifications } from "@/lib/store/account-store";
import { TYPE_META } from "./notificationMeta";
import { cn } from "@/lib/utils";

/** Panel flotante con las notificaciones recientes + enlace a ver todas. */
export function NotificationsPanel({
  onNavigate,
  viewAllHref = "/mi-cuenta/notificaciones",
}: {
  onNavigate: () => void;
  viewAllHref?: string;
}) {
  const { notifications, unreadCount, markRead } = useAccountNotifications();
  const recent = [...notifications]
    .sort((a, b) => Number(b.unread) - Number(a.unread))
    .slice(0, 5);

  return (
    <div className="w-[320px] overflow-hidden rounded-xl border border-[#e5e8e3] bg-white shadow-xl dark:border-[#304036] dark:bg-[#1d2921] sm:w-[360px]">
      <p className="flex items-center justify-between border-b border-[#eef0ec] px-4 py-3 dark:border-[#304036]">
        <span className="flex items-center gap-2 text-[13.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">
          <Bell size={15} className="text-primary dark:text-[#78c895]" />
          Notificaciones
        </span>
        {unreadCount > 0 ? (
          <span className="rounded-full bg-accent px-2 py-0.5 text-[10.5px] font-bold text-white">
            {unreadCount} nuevas
          </span>
        ) : null}
      </p>

      {recent.length === 0 ? (
        <p className="px-4 py-6 text-center text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">No tienes notificaciones.</p>
      ) : (
        <ul className="thin-scroll max-h-[340px] divide-y divide-[#eef0ec] overflow-y-auto dark:divide-[#304036]">
          {recent.map((n) => {
            const meta = TYPE_META[n.type];
            const Icon = meta.icon;
            const body = (
              <>
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", meta.bg)}>
                  <Icon size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">{n.title}</span>
                  <span className="block truncate text-[12px] text-[#66736a] dark:text-[#a4b0a7]">{n.text}</span>
                  <span className="block text-[11px] text-[#929b94] dark:text-[#a4b0a7]">
                    {new Date(n.createdAt).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                </span>
                {n.unread ? (
                  <span aria-label="Sin leer" className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                ) : null}
              </>
            );
            const cls =
              "flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#faf8f1] dark:hover:bg-[#243229] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#78c895]";
            return (
              <li key={n.id}>
                {n.orderId || n.href ? (
                  <Link
                    href={n.orderId ? `/mi-cuenta/pedidos/${n.orderId}` : n.href ?? "/mi-cuenta/notificaciones"}
                    onClick={() => {
                      markRead(n.id);
                      onNavigate();
                    }}
                    className={cls}
                  >
                    {body}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      markRead(n.id);
                      onNavigate();
                    }}
                    className={cls}
                  >
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Link
        href={viewAllHref}
        onClick={onNavigate}
        className="flex items-center justify-center gap-1.5 border-t border-[#eef0ec] bg-[#faf8f1] px-4 py-2.5 text-[12.5px] font-bold text-primary transition-colors hover:bg-[#eef3ec] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#78c895] dark:border-[#304036] dark:bg-[#17211a] dark:text-[#78c895] dark:hover:bg-[#243229]"
      >
        Ver todas las notificaciones
        <ArrowRight size={14} />
      </Link>
    </div>
  );
}
