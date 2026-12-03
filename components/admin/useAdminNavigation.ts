"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";

import { ADMIN_SECTIONS, findAdminRoute, type AdminSection } from "@/lib/admin/navigation";
import { useAdminAccess } from "./AdminAccessProvider";

/** Secciones del panel filtradas por los permisos efectivos del usuario. */
export function useVisibleAdminSections(): AdminSection[] {
  const { can } = useAdminAccess();
  return useMemo(
    () => ADMIN_SECTIONS
      .map((section) => ({ ...section, routes: section.routes.filter((route) => can(route.access)) }))
      .filter((section) => section.routes.length > 0),
    [can],
  );
}

/** Ruta del registro que corresponde a la página actual (incluye subpáginas). */
export function useCurrentAdminRoute() {
  const pathname = usePathname();
  return useMemo(() => findAdminRoute(pathname), [pathname]);
}
