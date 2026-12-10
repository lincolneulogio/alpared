"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronsLeft, ChevronsRight, LogOut, type LucideIcon } from "lucide-react";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { useSession } from "@/components/cuenta/SessionContext";
import { ADMIN_BASE, adminHref } from "@/lib/admin/navigation";
import { cn } from "@/lib/utils";
import { useCurrentAdminRoute, useVisibleAdminSections } from "./useAdminNavigation";

const footerAction = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-white/70 transition-colors duration-200 hover:text-white";

function SidebarLink({ href, label, icon: Icon, active, collapsed, onNavigate }: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center rounded-lg transition-all duration-200",
        collapsed ? "justify-center p-2.5" : "my-px gap-2.5 px-3 py-2 text-[13px] font-medium",
        active ? "bg-white/15 font-bold text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
        !active && !collapsed && "hover:translate-x-0.5",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-accent transition-all duration-300",
          active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0",
        )}
      />
      <Icon size={collapsed ? 17 : 16} className="shrink-0" />
      {collapsed ? null : label}
    </Link>
  );
}

/** Sidebar fijo tipo dashboard: secciones según permisos y modo colapsado. */
export function AdminSidebar({ collapsed, onToggleCollapse, onNavigate }: {
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const { logout } = useSession();
  const sections = useVisibleAdminSections();
  const current = useCurrentAdminRoute();

  return (
    <div className="flex h-full flex-col bg-[#0e3a25] p-4 text-white">
      <Link
        href={ADMIN_BASE}
        onClick={onNavigate}
        title="Panel principal"
        aria-label="AlpaRed panel"
        className={cn("flex shrink-0 items-center gap-2.5 rounded-lg px-2 py-3 transition-colors hover:bg-white/5", collapsed && "justify-center px-0")}
      >
        <BrandLogo size={collapsed ? 28 : 40} />
        {collapsed ? null : (
          <span className="leading-none">
            <span className="block font-heading text-[15px] font-bold">ALPARED</span>
            <span className="text-[9px] font-bold tracking-[0.22em] text-accent uppercase">Panel</span>
          </span>
        )}
      </Link>

      <nav aria-label="Secciones del panel" className="mt-1 min-h-0 flex-1 overscroll-contain overflow-y-auto no-scrollbar">
        {sections.map((section) => (
          <div key={section.title} className={collapsed ? undefined : "mt-1"}>
            {collapsed ? null : (
              <p className={cn(
                "px-3 py-2 text-[10.5px] font-bold tracking-[0.14em] uppercase",
                current?.section === section.title ? "text-white/90" : "text-white/50",
              )}>
                {section.title}
              </p>
            )}
            <ul className={collapsed ? "space-y-0.5" : undefined} aria-label={collapsed ? section.title : undefined}>
              {section.routes.map((route) => (
                <li key={route.path}>
                  <SidebarLink
                    href={adminHref(route.path)}
                    label={route.label}
                    icon={route.icon}
                    active={current?.path === route.path}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-3 shrink-0 space-y-0.5 border-t border-white/10 bg-[#0e3a25] pt-2">
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expandir menú" : "Contraer menú"}
            aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
            aria-expanded={!collapsed}
            className={cn(footerAction, "hover:bg-white/10", collapsed && "justify-center px-2")}
          >
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            {collapsed ? null : "Contraer"}
          </button>
        ) : null}
        <Link href="/" onClick={onNavigate} title="Ver tienda" aria-label="Ver tienda" className={cn(footerAction, "hover:bg-white/10", collapsed && "justify-center px-2")}>
          <ArrowLeft size={16} />
          {collapsed ? null : "Ver tienda"}
        </Link>
        <button
          type="button"
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
          className={cn(footerAction, "hover:bg-red-500/20", collapsed && "justify-center px-2")}
        >
          <LogOut size={16} />
          {collapsed ? null : "Cerrar sesión"}
        </button>
      </div>
    </div>
  );
}
