import { AdminPage } from "@/components/admin/AdminPage";
import { PagosView } from "@/components/admin/views/PagosView";

export default function Page() {
  return (
    <AdminPage path="/pagos">
      <PagosView />
    </AdminPage>
  );
}
