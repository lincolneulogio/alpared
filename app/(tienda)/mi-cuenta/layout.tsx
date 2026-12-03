import type { ReactNode } from "react";

import { requireRole } from "@/lib/auth-guards";

export default async function MiCuentaLayout({ children }: { children: ReactNode }) {
  await requireRole(["CUSTOMER"]);
  return children;
}
