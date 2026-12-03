import { AdminPage } from "@/components/admin/AdminPage";
import { ProveedoresView } from "@/components/admin/views/ProveedoresView";

export default function Page() {
  return (
    <AdminPage path="/proveedores">
      <ProveedoresView />
    </AdminPage>
  );
}
