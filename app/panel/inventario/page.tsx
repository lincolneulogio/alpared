import { AdminPage } from "@/components/admin/AdminPage";
import { InventarioView } from "@/components/admin/views/InventarioView";

export default function Page() {
  return (
    <AdminPage path="/inventario">
      <InventarioView />
    </AdminPage>
  );
}
