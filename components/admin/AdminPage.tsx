import { redirect } from "next/navigation";

import { canAccess } from "@/lib/admin-permissions";
import { adminHref, findAdminRoute } from "@/lib/admin/navigation";
import { getAdminViewer } from "@/lib/admin/server-auth";
import { AdminShell } from "./AdminShell";

interface AdminPageProps {
  /** Ruta registrada en `ADMIN_SECTIONS` (sin el prefijo /panel), p. ej. "/catalogo". */
  path: string;
  /** Sobrescriben el título y subtítulo del registro (útil en subpáginas de detalle). */
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Página del panel: resuelve título y permiso desde el registro y verifica el
 * acceso en el servidor antes de renderizar la vista (deny by default).
 */
export async function AdminPage({ path, title, subtitle, children }: AdminPageProps) {
  const route = findAdminRoute(adminHref(path));
  if (!route) throw new Error(`Ruta del panel no registrada: ${path}`);

  const viewer = await getAdminViewer();
  // Sesión válida pero cuenta inactiva o sin rol de personal: fuera del panel.
  if (!viewer) redirect("/");

  const allowed = canAccess(viewer.role, viewer.permissions, route.access);
  return (
    <AdminShell
      title={title ?? route.title}
      subtitle={subtitle ?? route.subtitle}
      access={{ role: viewer.role, permissions: viewer.permissions }}
    >
      {allowed ? children : null}
    </AdminShell>
  );
}
