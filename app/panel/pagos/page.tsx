"use client";

import { AdminShell } from "@/components/admin";
import { PagosView } from "@/components/admin/views/PagosView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Pagos" subtitle="Verificación de pagos con Yape, transferencia y tarjeta.">
      <PagosView base="/panel" />
    </AdminShell>
  );
}
