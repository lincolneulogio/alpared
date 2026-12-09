import { AdminPage } from "@/components/admin/AdminPage";
import { FinanzasView } from "@/components/admin/views/FinanzasView";

export default function Page() {
  return (
    <AdminPage path="/finanzas">
      <FinanzasView />
    </AdminPage>
  );
}
