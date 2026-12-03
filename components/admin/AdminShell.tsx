"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell, ChevronsLeft, ChevronsRight, LogOut, Menu, Moon, Search, Sun, X } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { ADMIN_MENU } from "./data";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useSession, ROLE_META } from "@/components/cuenta/SessionContext";
import { useAccountNotifications } from "@/lib/store/account-store";
import { NotificationsPanel } from "@/components/cuenta/NotificationsPanel";
import { cn } from "@/lib/utils";
import { useAdminSidebarState } from "./AdminSidebarState";
import { ADMIN_MENU_PERMISSION_BY_PATH, type AdminPermissionModule } from "@/lib/admin-permissions";
import { AdminCommandPalette } from "./AdminCommandPalette";

export type AdminBase = "/panel" | "/superadmin" | "/staff";

type AdminPermissionMap = Record<string, boolean>;
const AdminPermissionContext = createContext<AdminPermissionMap | null>(null);

export function useAdminModuleAccess(module: AdminPermissionModule): boolean {
  const permissions = useContext(AdminPermissionContext);
  return permissions === null || permissions[module] === true;
}

function moduleForAdminPath(pathname: string, base: AdminBase): AdminPermissionModule | null {
  const relativePath = pathname === base ? "" : pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : null;
  if (relativePath === null) return null;
  const match = Object.keys(ADMIN_MENU_PERMISSION_BY_PATH)
    .filter((path) => path === "" ? relativePath === "" : relativePath === path || relativePath.startsWith(`${path}/`))
    .sort((left, right) => right.length - left.length)[0];
  return match === undefined ? null : ADMIN_MENU_PERMISSION_BY_PATH[match] ?? null;
}

function parsePermissionMap(value: unknown): AdminPermissionMap {
  if (!Array.isArray(value)) throw new Error("Permisos inválidos");
  const permissions: AdminPermissionMap = {};
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null || !("module" in entry) || !("enabled" in entry)) continue;
    if (typeof entry.module === "string" && typeof entry.enabled === "boolean") {
      permissions[entry.module] = entry.enabled;
    }
  }
  return permissions;
}

function sectionOf(pathname: string, base: AdminBase): string | null {
  for (const section of ADMIN_MENU) {
    for (const item of section.items) {
      const href = `${base}${item.path}`;
      if (item.path === "" ? pathname === base : pathname === href || pathname.startsWith(`${href}/`)) {
        return section.title;
      }
    }
  }
  return null;
}

function pageOf(pathname: string, base: AdminBase): { section: string; label: string } | null {
  for (const section of ADMIN_MENU) {
    for (const item of section.items) {
      const href = `${base}${item.path}`;
      if (item.path === "" ? pathname === base : pathname === href || pathname.startsWith(`${href}/`)) {
        return { section: section.title, label: item.label };
      }
    }
  }
  return null;
}

/** Sidebar fijo tipo dashboard: todas las secciones visibles y modo colapsado. */
function AdminSidebar({ base, collapsed, onToggleCollapse, onNavigate }: { base: AdminBase; collapsed: boolean; onToggleCollapse?: () => void; onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, logout } = useSession();
  const modulePermissions = useContext(AdminPermissionContext);

  return (
    <div className="flex h-full flex-col bg-[#0e3a25] p-4 text-white">
      <Link
        href={base}
        onClick={onNavigate}
        title="Panel principal"
        className={cn(
          "flex shrink-0 items-center gap-2.5 rounded-lg px-2 py-3 transition-colors hover:bg-white/5",
          collapsed && "justify-center px-0"
        )}
        aria-label="AlpaRed panel"
      >
        <BrandLogo size={collapsed ? 28 : 40} />
        {!collapsed ? (
          <span className="leading-none">
            <span className="block font-heading text-[15px] font-bold">ALPARED</span>
            <span className="text-[9px] font-bold tracking-[0.22em] text-accent uppercase">
              {base === "/panel" ? "Panel" : base === "/superadmin" ? "Superadmin" : "Staff"}
            </span>
          </span>
        ) : null}
      </Link>

      <nav aria-label="Secciones del panel" className="mt-1 min-h-0 flex-1 overflow-y-auto no-scrollbar">
        {ADMIN_MENU.map((section) => {
          const items = section.items.filter((item) => {
            if (!role || !item.roles.includes(role)) return false;
            // /staff no tiene las páginas exclusivas de SUPERADMIN (auditoría,
            // configuración, personal, roles): ocultarlas evita enlaces 404.
            if (base === "/staff" && !item.roles.includes("ADMIN")) return false;
            if (role !== "ADMIN") return true;
            const moduleName = ADMIN_MENU_PERMISSION_BY_PATH[item.path];
            return moduleName !== undefined && modulePermissions?.[moduleName] === true;
          });
          if (items.length === 0) return null;
          const containsActive = sectionOf(pathname, base) === section.title;
          // En modo colapsado se muestran solo iconos con tooltip nativo.
          if (collapsed) {
            return (
              <ul key={section.title} className="space-y-0.5" aria-label={section.title}>
                {items.map(({ label, path, icon: Icon }) => {
                  const href = `${base}${path}`;
                  const active = path === "" ? pathname === base : pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <li key={path + label}>
                      <Link
                        href={href}
                        onClick={onNavigate}
                        title={label}
                        aria-label={label}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex items-center justify-center rounded-lg p-2.5 transition-all duration-200",
                          active ? "bg-white/15 font-bold text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                        )}
                      >
                        <Icon size={17} />
                        <span
                          aria-hidden
                          className={cn(
                            "absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-accent transition-all duration-300",
                            active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
                          )}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            );
          }
          return (
            <div key={section.title} className="mt-1">
              <p
                className={cn(
                  "px-3 py-2 text-[10.5px] font-bold tracking-[0.14em] uppercase",
                  containsActive ? "text-white/90" : "text-white/50"
                )}
              >
                {section.title}
              </p>
              <ul>
                {items.map(({ label, path, icon: Icon }) => {
                  const href = `${base}${path}`;
                  const active = path === "" ? pathname === base : pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <li key={path + label}>
                      <Link
                        href={href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative my-px flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-200",
                          active ? "bg-white/15 font-bold text-white" : "text-white/70 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-accent transition-all duration-300",
                            active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
                          )}
                        />
                        <Icon size={16} className="shrink-0" />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="mt-3 shrink-0 space-y-0.5 border-t border-white/10 bg-[#0e3a25] pt-2">
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expandir menú" : "Contraer menú"}
            aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
            aria-expanded={!collapsed}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-white/70 transition-colors duration-200 hover:bg-white/10 hover:text-white",
              collapsed && "justify-center px-2"
            )}
          >
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            {!collapsed ? "Contraer" : null}
          </button>
        ) : null}
        <Link
          href="/"
          onClick={onNavigate}
          title="Ver tienda"
          aria-label="Ver tienda"
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-white/70 transition-colors duration-200 hover:bg-white/10 hover:text-white",
            collapsed && "justify-center px-2"
          )}
        >
          <ArrowLeft size={16} />
          {!collapsed ? "Ver tienda" : null}
        </Link>
        <button
          type="button"
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-white/70 transition-colors duration-200 hover:bg-red-500/20 hover:text-white",
            collapsed && "justify-center px-2"
          )}
        >
          <LogOut size={16} />
          {!collapsed ? "Cerrar sesión" : null}
        </button>
      </div>
    </div>
  );
}

/** Cabecera del panel: menú móvil, breadcrumb, notificaciones y cuenta según rol. */
function AdminTopbar({ base, onMenu }: { base: AdminBase; onMenu: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, user, logout } = useSession();
  const { unreadCount } = useAccountNotifications();
  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "Usuario";
  const displayEmail = user?.email ?? "";
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);

  const current = pageOf(pathname, base);

  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";
  const openNotif = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setNotifOpen(true);
  };
  const scheduleCloseNotif = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setNotifOpen(false), 180);
  };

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

  return (
    <div className="sticky top-0 z-40 border-b border-[#e5e8e3] bg-white/95 backdrop-blur-sm dark:border-[#26362b] dark:bg-[#111a14]/95">
      <div className="flex items-center gap-3 px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Abrir menú del panel"
          className="rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] dark:text-gray-200 dark:hover:bg-gray-800 lg:hidden"
        >
          <Menu size={20} />
        </button>
        <nav aria-label="Ubicación actual" className="flex min-w-0 flex-1 items-center gap-1.5 text-[12.5px]">
          <Link href={base} className="shrink-0 font-semibold text-[#66736a] hover:text-primary dark:text-gray-300 dark:hover:text-primary">
            Panel
          </Link>
          {current ? (
            <>
              <span aria-hidden className="text-[#c9cfcb] dark:text-gray-600">/</span>
              <span className="hidden shrink-0 text-[#66736a] sm:inline dark:text-gray-300">{current.section}</span>
              <span aria-hidden className="hidden text-[#c9cfcb] sm:inline dark:text-gray-600">/</span>
              <span aria-current="page" className="truncate font-bold text-[#17251c] dark:text-white">{current.label}</span>
            </>
          ) : null}
        </nav>

        {/* Command Palette Trigger (Ctrl+K / Cmd+K) */}
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label="Buscar en el panel (Ctrl+K)"
          className="flex items-center gap-2 rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-2.5 py-1.5 text-[12px] text-[#66736a] transition-all hover:border-primary/40 hover:bg-white hover:text-primary dark:border-[#26362b] dark:bg-[#16221a] dark:text-[#a4b0a7] dark:hover:border-[#78c895]/50 dark:hover:bg-[#1a2b20]"
        >
          <Search size={14} className="text-[#929b94] dark:text-[#78c895]" />
          <span className="hidden md:inline">Buscar pedidos, artículos o acciones…</span>
          <span className="hidden sm:inline md:hidden">Buscar…</span>
          <kbd className="pointer-events-none hidden items-center gap-0.5 rounded border border-[#d0d7cf] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#66736a] sm:inline-flex dark:border-[#324538] dark:bg-[#111a14] dark:text-[#a4b0a7]">
            <span className="text-[9px]">⌘</span>K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label={isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
          title={isDark ? "Tema claro" : "Tema oscuro"}
          className="rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-gray-200 dark:hover:bg-[#1b3427] dark:hover:text-[#78c895]"
        >
          {isDark ? <Sun size={19} /> : <Moon size={19} />}
        </button>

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
            className="relative rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-gray-200 dark:hover:bg-[#1b3427] dark:hover:text-[#78c895]"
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
              <NotificationsPanel
                viewAllHref={`${base}/notificaciones`}
                onNavigate={() => setNotifOpen(false)}
              />
            </div>
          ) : null}
        </div>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Abrir menú de usuario"
            aria-expanded={open}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-[#f4f6f0] dark:hover:bg-[#1b3427]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-heading text-[12px] font-bold text-white">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <span className="hidden text-left leading-tight md:block">
              <span className="block max-w-52 truncate text-[12px] font-bold text-[#17251c] dark:text-white">
                {displayName}
              </span>
              <span className="block text-[10.5px] text-[#66736a] dark:text-gray-400">{role ? ROLE_META[role].label : ""}</span>
            </span>
          </button>
          {open ? (
            <div role="menu" aria-label="Usuario" className="absolute top-11 right-0 w-60 overflow-hidden rounded-xl border border-[#e5e8e3] bg-white shadow-xl dark:border-[#304036] dark:bg-[#1d2921]">
              <p className="border-b border-[#eef0ec] px-4 py-3 text-[12px] text-[#66736a] dark:border-[#304036] dark:text-[#a4b0a7]">
                <strong className="block text-[13px] text-[#17251c] dark:text-[#e8efe9]">
                  {displayName}
                </strong>
                {displayEmail ? <span className="mt-0.5 block break-all">{displayEmail}</span> : null}
                {role ? <span className="block">{ROLE_META[role].label}</span> : null}
              </p>
              <Link
                href="/"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-medium text-[#344054] transition-colors hover:bg-[#f4f6f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#78c895] dark:text-[#e8efe9] dark:hover:bg-[#243229]"
              >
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
                className="flex w-full items-center gap-2.5 border-t border-[#eef0ec] px-4 py-2.5 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#78c895] dark:border-[#304036] dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <LogOut size={16} />
                Cerrar sesión
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <AdminCommandPalette base={base} open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}

/** Pie del panel con información del rol. */
function AdminFooter() {
  const { role } = useSession();
  return (
    <footer className="border-t border-[#e5e8e3] bg-white dark:border-[#26362b] dark:bg-[#111a14]">
      <div className="flex flex-col items-center justify-between gap-2 px-4 py-4 text-[12px] text-[#66736a] sm:flex-row sm:px-6 dark:text-gray-400">
        <p>© {new Date().getFullYear()} AlpaRed · Panel</p>
        <p className="flex items-center gap-3">
          <span>
            Sesión: <strong className="text-[#17251c] dark:text-white">{role ? ROLE_META[role].label : ""}</strong>
          </span>
          <Link href="/" className="hover:text-primary hover:underline dark:hover:text-primary">Ver tienda</Link>
          <Link href="/contacto" className="hover:text-primary hover:underline dark:hover:text-primary">
            Soporte
          </Link>
        </p>
      </div>
    </footer>
  );
}

/** Layout full-width del panel: sidebar fijo + header + contenido + footer. */
export function AdminShell({ base, title, subtitle, children }: { base: AdminBase; title: string; subtitle: string; children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modulePermissions, setModulePermissions] = useState<AdminPermissionMap | null>(null);
  const { collapsed, toggleCollapse } = useAdminSidebarState();
  const { role } = useSession();
  const pathname = usePathname();
  const currentModule = moduleForAdminPath(pathname, base);

  useEffect(() => {
    let active = true;
    let requestId = 0;
    if (role !== "ADMIN") {
      setModulePermissions(null);
      return () => { active = false; };
    }

    setModulePermissions(null);
    const refreshPermissions = async () => {
      const currentRequestId = ++requestId;
      try {
        const response = await fetch("/api/admin/permissions", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "No se pudieron verificar los permisos");
        const permissions = parsePermissionMap(result.permissions);
        if (active && currentRequestId === requestId) setModulePermissions(permissions);
      } catch {
        if (active && currentRequestId === requestId) setModulePermissions({});
      }
    };
    const refreshWhenVisible = () => {
      if (!document.hidden) void refreshPermissions();
    };

    void refreshPermissions();
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const refreshInterval = window.setInterval(refreshWhenVisible, 30_000);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.clearInterval(refreshInterval);
    };
  }, [role]);

  const permissionsLoading = role === "ADMIN" && modulePermissions === null;
  // Rutas sin módulo asignado (auditoría, configuración, personal, roles) son
  // exclusivas de SUPERADMIN: un ADMIN que llegue por URL directa ve el aviso.
  const moduleDenied = role === "ADMIN"
    && modulePermissions !== null
    && (currentModule === null || modulePermissions[currentModule] !== true);

  // Bloquea el scroll del fondo mientras el drawer móvil está abierto.
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  return (
    <AdminPermissionContext.Provider value={modulePermissions}>
      <div className="admin-panel min-h-dvh bg-[#f4f6f0] font-sans dark:bg-background lg:flex lg:items-stretch">
      {/* Drawer móvil */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú del panel">
          <div
            className="absolute inset-0 bg-black/50 transition-opacity duration-300"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-hidden bg-[#0e3a25] transition-transform duration-300">
            <button
              type="button"
              autoFocus
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar menú"
              className="absolute top-3 right-3 z-10 rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={18} />
            </button>
            <div className="min-h-0 flex-1">
              <AdminSidebar base={base} collapsed={false} onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Sidebar fijo desktop */}
      <div className={cn("hidden shrink-0 transition-[width] duration-300 ease-in-out lg:block", collapsed ? "w-[76px]" : "w-60")}>
        <div className="sticky top-0 h-dvh overflow-hidden">
          <AdminSidebar base={base} collapsed={collapsed} onToggleCollapse={toggleCollapse} />
        </div>
      </div>

      {/* Columna principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar base={base} onMenu={() => setMobileOpen(true)} />
        <div className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <header>
            <h1 className="font-heading text-[22px] font-bold text-[#17251c] dark:text-foreground sm:text-[24px]">{title}</h1>
            <p className="text-[13px] text-[#66736a] dark:text-muted-foreground">{subtitle}</p>
          </header>
          <div className="mt-5">
            {permissionsLoading ? (
              <p role="status" className="text-sm text-[#66736a]">Verificando permisos de acceso…</p>
            ) : moduleDenied ? (
              <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                Tu cuenta no tiene acceso a este módulo. Solicita a SUPERADMIN que habilite el permiso correspondiente.
              </p>
            ) : children}
          </div>
        </div>
        <AdminFooter />
      </div>
      </div>
    </AdminPermissionContext.Provider>
  );
}
