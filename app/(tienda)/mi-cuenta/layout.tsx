import type { Metadata } from "next";
import type { ReactNode } from "react";

import { requireRole } from "@/lib/auth-guards";

/** Área privada del cliente: no debe aparecer en buscadores. */
export const metadata: Metadata = {
  title: "Mi cuenta | AlpaRed",
  robots: { index: false, follow: false },
};

export default async function MiCuentaLayout({ children }: { children: ReactNode }) {
  await requireRole(["CUSTOMER"]);
  return children;
}
