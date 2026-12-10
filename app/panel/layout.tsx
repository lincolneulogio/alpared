import type { ReactNode } from "react";

import { AdminProvider } from "@/components/admin";
import { requireStaffWithTwoFactor } from "@/lib/auth-guards";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireStaffWithTwoFactor();
  return <AdminProvider>{children}</AdminProvider>;
}
