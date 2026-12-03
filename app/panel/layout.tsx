import type { ReactNode } from "react";

import { AdminProvider } from "@/components/admin";
import { requireRole } from "@/lib/auth-guards";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireRole(["ADMIN", "SUPERADMIN"]);
  return <AdminProvider>{children}</AdminProvider>;
}
