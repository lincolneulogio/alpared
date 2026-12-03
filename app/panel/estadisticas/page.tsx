import { AdminPage } from "@/components/admin/AdminPage";
import { EstadisticasView } from "@/components/admin/views/EstadisticasView";

export default function Page() {
  return (
    <AdminPage path="/estadisticas">
      <EstadisticasView />
    </AdminPage>
  );
}
