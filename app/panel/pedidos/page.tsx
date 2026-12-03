import { AdminPage } from "@/components/admin/AdminPage";
import { PedidosView } from "@/components/admin/views/PedidosView";

export default function Page() {
  return (
    <AdminPage path="/pedidos">
      <PedidosView />
    </AdminPage>
  );
}
