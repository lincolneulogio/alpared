"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, SquarePen } from "lucide-react";
import { ACCOUNT_MENU } from "./data";
import { useAccount } from "./AccountContext";
import { useSession, ROLE_META } from "./SessionContext";
import { cn } from "@/lib/utils";

/** Sidebar de Mi cuenta con activo automático y badge de notificaciones. */
export function AccountSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, unreadCount } = useAccount();
  const { logout, role } = useSession();
  const roleMeta = role ? ROLE_META[role] : null;

  return (
    <aside className="h-fit rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] lg:sticky lg:top-24 dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]" aria-label="Menú de mi cuenta">
      <div className="flex items-center gap-3 rounded-lg bg-[#faf8f1] p-3 dark:bg-muted">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e5e8e3] font-heading text-[15px] font-bold text-[#17251c] dark:bg-[#304036] dark:text-[#e8efe9]">
          {user.image ? (
            <Image src={user.image} alt="" fill sizes="44px" unoptimized className="object-cover" />
          ) : user.initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[13.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">
              {user.firstName} {user.lastName}
            </p>
            {roleMeta && (
              <span className={cn(
                "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold",
                role === "SUPERADMIN" && "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
                role === "ADMIN" && "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
                role === "CUSTOMER" && "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
              )}>
                {roleMeta.label}
              </span>
            )}
          </div>
          <p className="truncate text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">{user.email}</p>
        </div>
        <Link href="/mi-cuenta/perfil" aria-label="Editar perfil" className="rounded-md p-1.5 text-primary hover:bg-white dark:text-[#78c895] dark:hover:bg-[#243229]">
          <SquarePen size={15} />
        </Link>
      </div>

      <nav className="mt-2" aria-label="Secciones de mi cuenta">
        <ul className="space-y-0.5">
          {ACCOUNT_MENU.map(({ label, href, icon: Icon, badge }) => {
            const active = href === "/mi-cuenta" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
            if (label === "Cerrar sesión") {
              return (
                <li key={href + label}>
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      router.push("/login");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13.5px] font-medium text-[#344054] transition-colors hover:bg-red-50 hover:text-red-600 dark:text-[#e8efe9] dark:hover:bg-red-950/40"
                  >
                    <LogOut size={17} />
                    <span className="flex-1 text-left">{label}</span>
                  </button>
                </li>
              );
            }
            return (
              <li key={href + label}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors",
                    active ? "bg-[#e8f0ea] font-bold text-primary dark:bg-[#1b3427] dark:text-[#78c895]" : "text-[#344054] hover:bg-[#f4f6f0] dark:text-[#e8efe9] dark:hover:bg-[#243229]"
                  )}
                >
                  <Icon size={17} />
                  <span className="flex-1">{label}</span>
                  {badge === "notifications" && unreadCount > 0 ? (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[10.5px] font-bold text-white">
                      {unreadCount}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
