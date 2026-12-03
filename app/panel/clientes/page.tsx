import { AdminPage } from "@/components/admin/AdminPage";
import { ClientesView } from "@/components/admin/views/ClientesView";

export default function Page() {
  return (
    <AdminPage path="/clientes">
      <ClientesView />
    </AdminPage>
  );
}
