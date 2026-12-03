import { AdminShell } from "@/components/admin";
import { ProveedoresView } from "@/components/admin/views/ProveedoresView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Proveedores" subtitle="Proveedores y contactos gestionados por el equipo de AlpaRed.">
      <ProveedoresView />
    </AdminShell>
  );
}
