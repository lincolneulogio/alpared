import { AdminPage } from "@/components/admin/AdminPage";
import { LeadsView } from "@/components/admin/views/LeadsView";

export default function Page() {
  return (
    <AdminPage path="/consultas">
      <LeadsView />
    </AdminPage>
  );
}
