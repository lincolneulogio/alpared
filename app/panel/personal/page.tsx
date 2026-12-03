import { AdminPage } from "@/components/admin/AdminPage";
import { PersonalView } from "@/components/admin/views/PersonalView";

export default function Page() {
  return (
    <AdminPage path="/personal">
      <PersonalView />
    </AdminPage>
  );
}
