import type { ReactNode } from "react";

import { requireRole } from "@/lib/auth-guards";

export default async function SuperadminSectionLayout({ children }: { children: ReactNode }) {
  await requireRole(["SUPERADMIN"]);
  return children;
}
