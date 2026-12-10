"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { ROLE_META } from "@/components/cuenta/SessionContext";
import { cn } from "@/lib/utils";
import { AdminAccessProvider, useAdminAccess, type AdminAccessSnapshot } from "./AdminAccessProvider";
import { AdminSidebar } from "./AdminSidebar";
import { useAdminSidebarState } from "./AdminSidebarState";
import { AdminFooter, AdminTopbar } from "./AdminTopbar";
import { useCurrentAdminRoute } from "./useAdminNavigation";

export { useAdminModuleAccess } from "./AdminAccessProvider";

interface AdminShellProps {
  title: string;
  subtitle: string;
  access: AdminAccessSnapshot;
  children: React.ReactNode;
}

function AccessDenied() {
  return (
    <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
      Tu cuenta no tiene acceso a este módulo. Solicita a SUPERADMIN que habilite el permiso correspondiente.
    </p>
  );
}

/** Contenido de la página: se oculta si los permisos vigentes ya no permiten la ruta. */
function GuardedContent({ children }: { children: React.ReactNode }) {
  const { can } = useAdminAccess();
  const route = useCurrentAdminRoute();
  return route && can(route.access) ? children : <AccessDenied />;
}

function MobileDrawer({ onClose }: { onClose: () => void }) {
  // Bloquea el scroll del fondo mientras el drawer está abierto.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú del panel">
      <div className="absolute inset-0 bg-black/50 transition-opacity duration-300" onClick={onClose} aria-hidden />
      <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-hidden bg-[#0e3a25] transition-transform duration-300">
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label="Cerrar menú"
          className="absolute top-3 right-3 z-10 rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>
        <div className="min-h-0 flex-1">
          <AdminSidebar collapsed={false} onNavigate={onClose} />
        </div>
      </div>
    </div>
  );
}

/** Estructura del panel. Se monta desde `AdminPage`, que verifica el acceso en el servidor. */
export function AdminShell({ title, subtitle, access, children }: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { collapsed, toggleCollapse } = useAdminSidebarState();

  return (
    <AdminAccessProvider initial={access}>
      <div className="admin-panel min-h-dvh bg-[#f4f6f0] font-sans dark:bg-background lg:flex lg:items-stretch">
        {mobileOpen ? <MobileDrawer onClose={() => setMobileOpen(false)} /> : null}

        <div className={cn("hidden shrink-0 transition-[width] duration-300 ease-in-out lg:block", collapsed ? "w-[76px]" : "w-60")}>
          <div className="fixed inset-y-0 left-0 z-30 overflow-hidden transition-[width] duration-300 ease-in-out" style={{ width: collapsed ? 76 : 240 }}>
            <AdminSidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <AdminTopbar onMenu={() => setMobileOpen(true)} />
          <div className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
            <header>
              <h1 className="font-heading text-[22px] font-bold text-[#17251c] dark:text-foreground sm:text-[24px]">{title}</h1>
              <p className="text-[13px] text-[#66736a] dark:text-muted-foreground">{subtitle}</p>
            </header>
            <div className="mt-5">
              <GuardedContent>{children}</GuardedContent>
            </div>
          </div>
          <AdminFooter roleLabel={ROLE_META[access.role].label} />
        </div>
      </div>
    </AdminAccessProvider>
  );
}
