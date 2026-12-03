import { AdminPage } from "@/components/admin/AdminPage";
import { DashboardView } from "@/components/admin/views/DashboardView";

export default function Page() {
  return (
    <AdminPage path="">
      <DashboardView />
    </AdminPage>
  );
}
