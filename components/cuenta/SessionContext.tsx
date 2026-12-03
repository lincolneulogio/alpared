"use client";

export {
  useSession,
  useSessionStore,
  ROLE_META,
  type UserRole,
} from "@/lib/store/session-store";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
