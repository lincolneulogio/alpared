import { AdminPage } from "@/components/admin/AdminPage";
import { ValoracionesView } from "@/components/admin/views/ValoracionesView";

export default function Page() {
  return (
    <AdminPage path="/valoraciones">
      <ValoracionesView />
    </AdminPage>
  );
}
