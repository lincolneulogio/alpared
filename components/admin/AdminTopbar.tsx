"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Menu, Moon, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { ADMIN_BASE } from "@/lib/admin/navigation";
import { AdminCommandPalette } from "./AdminCommandPalette";
import { AdminNotificationsBell, AdminUserMenu } from "./AdminTopbarMenus";
import { useCurrentAdminRoute } from "./useAdminNavigation";

const noopSubscribe = () => () => {};

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // El tema efectivo solo se conoce en el cliente: hasta hidratar se muestra el de claro.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const isDark = hydrated && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      title={isDark ? "Tema claro" : "Tema oscuro"}
      className="rounded-lg p-2 text-[#344054] transition-colors hover:bg-[#f4f6f0] hover:text-primary dark:text-gray-200 dark:hover:bg-[#1b3427] dark:hover:text-[#78c895]"
    >
      {isDark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}

function Breadcrumb() {
  const current = useCurrentAdminRoute();
  return (
    <nav aria-label="Ubicación actual" className="flex min-w-0 flex-1 items-center gap-1.5 text-[12.5px]">
      <Link href={ADMIN_BASE} className="shrink-0 font-semibold text-[#66736a] hover:text-primary dark:text-gray-300 dark:hover:text-primary">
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
  );
}

/** Cabecera del panel: menú móvil, breadcrumb, búsqueda, tema, notificaciones y cuenta. */
export function AdminTopbar({ onMenu }: { onMenu: () => void }) {
  const [commandOpen, setCommandOpen] = useState(false);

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
        <Breadcrumb />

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

        <ThemeToggle />
        <AdminNotificationsBell />
        <AdminUserMenu />
      </div>

      <AdminCommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}

/** Pie del panel con información del rol. */
export function AdminFooter({ roleLabel }: { roleLabel: string }) {
  return (
    <footer className="border-t border-[#e5e8e3] bg-white dark:border-[#26362b] dark:bg-[#111a14]">
      <div className="flex flex-col items-center justify-between gap-2 px-4 py-4 text-[12px] text-[#66736a] sm:flex-row sm:px-6 dark:text-gray-400">
        <p>© {new Date().getFullYear()} AlpaRed · Panel</p>
        <p className="flex items-center gap-3">
          <span>
            Sesión: <strong className="text-[#17251c] dark:text-white">{roleLabel}</strong>
          </span>
          <Link href="/" className="hover:text-primary hover:underline dark:hover:text-primary">Ver tienda</Link>
          <Link href="/contacto" className="hover:text-primary hover:underline dark:hover:text-primary">Soporte</Link>
        </p>
      </div>
    </footer>
  );
}
