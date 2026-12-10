"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Bell, LogOut, UserRound } from "lucide-react";

import { NotificationsPanel } from "@/components/cuenta/NotificationsPanel";
import { ROLE_META, useSession } from "@/components/cuenta/SessionContext";
import { adminHref } from "@/lib/admin/navigation";
import { api } from "@/lib/http";
import { useAccountNotifications } from "@/lib/store/account-store";

const iconButton = "relative rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-gray-200 dark:hover:bg-[#1b3427] dark:hover:text-[#78c895]";
const menuItem = "flex w-full items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#78c895]";

/** Cierra un menú desplegable al hacer clic fuera o pulsar Escape. */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

export function AdminNotificationsBell() {
  const { unreadCount } = useAccountNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const clearTimer = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  };
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  useEffect(() => clearTimer, []);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => {
        clearTimer();
        setOpen(true);
      }}
      onMouseLeave={() => {
        clearTimer();
        closeTimer.current = window.setTimeout(() => setOpen(false), 180);
      }}
    >
      <button type="button" onClick={() => setOpen((value) => !value)} aria-label={`Notificaciones, ${unreadCount} sin leer`} aria-expanded={open} className={iconButton}>
        <Bell size={19} />
        {unreadCount > 0 ? (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute top-10 right-0 z-50">
          <NotificationsPanel viewAllHref={adminHref("/notificaciones")} onNavigate={() => setOpen(false)} />
        </div>
      ) : null}
    </div>
  );
}

export function AdminUserMenu() {
  const router = useRouter();
  const { role, user, logout } = useSession();
  const profile = useQuery({
    queryKey: ["admin", user?.id, "profile"],
    queryFn: () => api.get("admin/profile").json<{ image: string | null }>(),
    enabled: Boolean(user?.id && (role === "ADMIN" || role === "SUPERADMIN")),
    staleTime: 30_000,
  });
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "Usuario";
  const roleLabel = role ? ROLE_META[role].label : "";
  const profileImage = profile.isSuccess ? profile.data.image : user?.image;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Abrir menú de usuario"
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-[#f4f6f0] dark:hover:bg-[#1b3427]"
      >
        <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary font-heading text-[12px] font-bold text-white">
          {profileImage ? (
            <Image src={profileImage} alt="" fill sizes="32px" unoptimized className="object-cover" />
          ) : displayName.charAt(0).toUpperCase()}
        </span>
        <span className="hidden text-left leading-tight md:block">
          <span className="block max-w-52 truncate text-[12px] font-bold text-[#17251c] dark:text-white">{displayName}</span>
          <span className="block text-[10.5px] text-[#66736a] dark:text-gray-400">{roleLabel}</span>
        </span>
      </button>
      {open ? (
        <div role="menu" aria-label="Usuario" className="absolute top-11 right-0 w-60 overflow-hidden rounded-xl border border-[#e5e8e3] bg-white shadow-xl dark:border-[#304036] dark:bg-[#1d2921]">
          <p className="border-b border-[#eef0ec] px-4 py-3 text-[12px] text-[#66736a] dark:border-[#304036] dark:text-[#a4b0a7]">
            <strong className="block text-[13px] text-[#17251c] dark:text-[#e8efe9]">{displayName}</strong>
            {user?.email ? <span className="mt-0.5 block break-all">{user.email}</span> : null}
            {roleLabel ? <span className="block">{roleLabel}</span> : null}
          </p>
          <Link href={adminHref("/perfil")} role="menuitem" onClick={() => setOpen(false)} className={`${menuItem} text-[#344054] hover:bg-[#f4f6f0] dark:text-[#e8efe9] dark:hover:bg-[#243229]`}>
            <UserRound size={16} />
            Mi perfil
          </Link>
          <Link href="/" role="menuitem" onClick={() => setOpen(false)} className={`${menuItem} text-[#344054] hover:bg-[#f4f6f0] dark:text-[#e8efe9] dark:hover:bg-[#243229]`}>
            <ArrowLeft size={16} />
            Ver tienda
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              await logout();
              setOpen(false);
              router.push("/login");
            }}
            className={`${menuItem} border-t border-[#eef0ec] text-red-600 hover:bg-red-50 dark:border-[#304036] dark:text-red-400 dark:hover:bg-red-950/30`}
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      ) : null}
    </div>
  );
}
