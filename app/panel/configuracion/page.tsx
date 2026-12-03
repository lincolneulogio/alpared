"use client";

import { AdminShell } from "@/components/admin";
import { ConfiguracionView } from "@/components/admin/views/ConfiguracionView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Configuración" subtitle="Datos comerciales, pagos, notificaciones y seguridad.">
      <ConfiguracionView base="/panel" />
    </AdminShell>
  );
}
