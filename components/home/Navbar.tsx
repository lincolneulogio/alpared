"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Heart, LogOut, Moon, Package, Sun, User, ShoppingCart, Menu, X, ArrowRight } from "lucide-react";
import { useTheme } from "next-themes";
import { useQuery } from "@tanstack/react-query";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { useCart } from "@/components/cart/CartContext";
import { countItems } from "@/lib/catalog/terminology";
import { ROLE_META, useSession } from "@/components/cuenta/SessionContext";
import { useAccount } from "@/components/cuenta/AccountContext";
import { NotificationsPanel } from "@/components/cuenta/NotificationsPanel";
import { cn } from "@/lib/utils";
import { useSiteSnapshot } from "@/lib/site/use-site";
import { api } from "@/lib/http";
import { motion, AnimatePresence } from "motion/react";

/** Acciones de cuenta para clientes. */
function CustomerAccountArea() {
  const { logout } = useSession();
  const { user, unreadCount } = useAccount();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!open && !notifOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !notifRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setNotifOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, [open, notifOpen]);

  const openNotif = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setNotifOpen(true);
  };
  const scheduleCloseNotif = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setNotifOpen(false), 180);
  };

  const items = [
    { label: "Mi cuenta", href: "/mi-cuenta", icon: User },
    { label: "Mis pedidos", href: "/mi-cuenta/pedidos", icon: Package },
    { label: "Mis favoritos", href: "/mi-cuenta/favoritos", icon: Heart },
  ];

  return (
    <div className="flex items-center gap-0.5">
      <div
        ref={notifRef}
        className="relative"
        onMouseEnter={openNotif}
        onMouseLeave={scheduleCloseNotif}
      >
        <button
          type="button"
          onClick={() => setNotifOpen((v) => !v)}
          aria-label={`Notificaciones, ${unreadCount} sin leer`}
          aria-expanded={notifOpen}
          className="relative rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary"
        >
          <Bell size={19} />
          {unreadCount > 0 ? (
            <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">
              {unreadCount}
            </span>
          ) : null}
        </button>
        {notifOpen ? (
          <div className="absolute top-10 right-0 z-50">
            <NotificationsPanel onNavigate={() => setNotifOpen(false)} />
          </div>
        ) : null}
      </div>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Abrir menú de mi cuenta"
          aria-expanded={open}
          aria-haspopup="menu"
          className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary font-heading text-[12px] font-bold text-white transition-colors hover:bg-primary-hover"
        >
          {user.image ? (
            <Image src={user.image} alt="" fill sizes="32px" unoptimized className="object-cover" />
          ) : user.initials}
        </button>
        {open ? (
          <div role="menu" aria-label="Mi cuenta" className="absolute top-10 right-0 w-52 overflow-hidden rounded-xl border border-[#e5e8e3] bg-white shadow-xl">
            <p className="truncate border-b border-[#eef0ec] px-4 py-2.5 text-[12px] text-[#66736a]">
              Hola, <strong className="text-[#17251c]">{user.firstName}</strong>
            </p>
            {items.map(({ label, href, icon: Icon }) => (
              <Link
                key={href + label}
                href={href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary"
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                await logout();
                setOpen(false);
                router.push("/login");
              }}
              className="flex w-full items-center gap-2.5 border-t border-[#eef0ec] px-4 py-2.5 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <LogOut size={16} />
              Cerrar sesión
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function AccountArea() {
  const { isLoggedIn, isPending, role, user, logout } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const adminProfile = useQuery({
    queryKey: ["admin", user?.id, "profile"],
    queryFn: () => api.get("admin/profile").json<{ image: string | null }>(),
    enabled: Boolean(isLoggedIn && user?.id && role && role !== "CUSTOMER"),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (isPending) return null;

  if (!isLoggedIn) {
    return (
      <Link
        href="/login"
        aria-label="Iniciar sesión"
        title="Iniciar sesión"
        className="rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary"
      >
        <User size={19} />
      </Link>
    );
  }

  if (role !== "ADMIN" && role !== "SUPERADMIN") {
    return <CustomerAccountArea />;
  }

  const panelHref = "/panel";
  const roleLabel = ROLE_META[role].label;
  const name = user?.name?.trim() || roleLabel;
  const profileImage = adminProfile.isSuccess ? adminProfile.data.image : user?.image;
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Menú de ${roleLabel}`}
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary font-heading text-[12px] font-bold text-white transition-colors hover:bg-primary-hover"
      >
        {profileImage ? (
          <Image src={profileImage} alt="" fill sizes="32px" unoptimized className="object-cover" />
        ) : initials}
      </button>
      {open ? (
        <div role="menu" aria-label={`Cuenta de ${roleLabel}`} className="absolute top-10 right-0 w-56 overflow-hidden rounded-xl border border-[#e5e8e3] bg-white shadow-xl">
          <p className="truncate border-b border-[#eef0ec] px-4 py-2.5 text-[12px] text-[#66736a]">
            <strong className="text-[#17251c]">{name}</strong>
            <span className="block">{roleLabel}</span>
          </p>
          <Link
            href={panelHref}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-semibold text-primary transition-colors hover:bg-[#f4f6f0]"
          >
            {role === "SUPERADMIN" ? "Panel de administración" : "Panel de personal"}
            <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              await logout();
              setOpen(false);
              router.push("/login");
            }}
            className="flex w-full items-center gap-2.5 border-t border-[#eef0ec] px-4 py-2.5 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50"
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      ) : null}
    </div>
  );
}

interface NavLink {
  label: string;
  href: string;
}

function navLinkIsActive(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function PrimaryNav({
  links,
  pathname,
  activeHref,
  mobile = false,
  onNavigate,
}: {
  links: NavLink[];
  pathname: string;
  activeHref?: string;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const isActive = (href: string) => (activeHref ? href === activeHref : navLinkIsActive(href, pathname));

  if (mobile) {
    return (
      <nav className="flex flex-col gap-1" aria-label="Navegación móvil">
        {links.map(({ label, href }) => (
          <Link
            key={href + label}
            href={href}
            onClick={onNavigate}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors",
              isActive(href) ? "bg-[#e8f0ea] text-primary dark:bg-[#1b3427] dark:text-[#78c895]" : "text-[#344054] hover:bg-[#f4f6f0] dark:text-[#e8efe9] dark:hover:bg-[#243229]"
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navegación principal">
      {links.map(({ label, href }) => {
        const active = isActive(href);
        return (
          <Link
            key={href + label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative px-3 py-2 text-[13.5px] font-medium transition-colors",
              active ? "font-semibold text-primary" : "text-[#344054] hover:text-primary"
            )}
          >
            {label}
            {active ? <span aria-hidden className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-primary" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function Navbar({ activeHref }: { activeHref?: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const [themeReady, setThemeReady] = useState(false);
  const { count } = useCart();
  const { settings } = useSiteSnapshot();
  const navLinks: NavLink[] = [
    { label: "Inicio", href: "/" },
    { label: "Catálogo", href: "/catalogo" },
    { label: "Comparar", href: "/catalogo/comparar" },
    { label: "Nosotros", href: "/nosotros" },
    { label: "Contacto", href: "/contacto" },
  ];
  const { role, isPending } = useSession();
  useEffect(() => setThemeReady(true), []);
  const isDark = themeReady && resolvedTheme === "dark";
  const canShop = !isPending && role !== "ADMIN" && role !== "SUPERADMIN";
  const pathname = usePathname();
  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#e5e8e3] bg-white/95 backdrop-blur-sm dark:border-[#26362b] dark:bg-[#111a14]/95">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex min-w-0 shrink items-center gap-2.5" aria-label={`${settings.storeName} inicio`}>
          <BrandLogo size={40} priority />
          <span className="min-w-0 truncate font-heading text-[17px] font-bold tracking-tight text-primary">
            {settings.storeName}
          </span>
        </Link>

        <PrimaryNav links={navLinks} pathname={pathname} activeHref={activeHref} />

        {/* Acciones */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
            title={isDark ? "Tema claro" : "Tema oscuro"}
            className="rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-[#e8efe9] dark:hover:bg-[#1b3427] dark:hover:text-[#78c895]"
          >
            {isDark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <AccountArea />
          {canShop ? (
            <Link
              href="/carrito"
              aria-label={`Carrito, ${countItems(count)}`}
              className="relative rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-[#e8efe9] dark:hover:bg-[#243229] dark:hover:text-[#78c895]"
            >
              <ShoppingCart size={19} />
              <AnimatePresence mode="popLayout">
                {count > 0 ? (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.3, opacity: 0 }}
                    animate={{ scale: [1, 1.45, 0.9, 1.15, 1], opacity: 1 }}
                    exit={{ scale: 0.3, opacity: 0 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                    className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-white shadow-xs"
                  >
                    {count}
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="ml-1 rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] lg:hidden dark:text-[#e8efe9] dark:hover:bg-[#243229]"
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#e5e8e3] bg-white px-4 py-3 lg:hidden dark:border-[#304036] dark:bg-card">
          <PrimaryNav links={navLinks} pathname={pathname} activeHref={activeHref} mobile onNavigate={closeMobile} />
        </div>
      ) : null}
    </header>
  );
}

