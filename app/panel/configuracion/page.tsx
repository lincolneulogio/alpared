import { AdminPage } from "@/components/admin/AdminPage";
import { ConfiguracionView } from "@/components/admin/views/ConfiguracionView";

export default function Page() {
  return (
    <AdminPage path="/configuracion">
      <ConfiguracionView />
    </AdminPage>
  );
}
