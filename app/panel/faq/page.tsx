import { AdminPage } from "@/components/admin/AdminPage";
import { FaqView } from "@/components/admin/views/FaqView";

export default function Page() {
  return (
    <AdminPage path="/faq">
      <FaqView />
    </AdminPage>
  );
}
