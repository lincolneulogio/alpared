"use client";

import { AdminShell } from "@/components/admin";
import { NotificacionesAdminView } from "@/components/admin/views/NotificacionesView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Notificaciones" subtitle="Avisos de pedidos, pagos y stock del negocio.">
      <NotificacionesAdminView base="/panel" />
    </AdminShell>
  );
}
