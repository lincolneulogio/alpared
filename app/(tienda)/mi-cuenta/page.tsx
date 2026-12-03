"use client";

import Link from "next/link";
import { ArrowRight, Bell, Heart, MapPin, Package } from "lucide-react";
import {
  AccountBanner,
  AccountShell,
  OrdersTable,
  useAccount,
  useFavorites,
} from "@/components/cuenta";

export default function MiCuentaPage() {
  const { user, orders, addresses, unreadCount } = useAccount();
  const { favorites } = useFavorites();
  const recent = orders.slice(0, 5);

  const stats = [
    { icon: Package, value: orders.length, label: "Pedidos realizados", href: "/mi-cuenta/pedidos", link: "Ver mis pedidos" },
    { icon: Heart, value: favorites.length, label: "Favoritos", href: "/mi-cuenta/favoritos", link: "Ver favoritos" },
    { icon: MapPin, value: addresses.length, label: "Direcciones guardadas", href: "/mi-cuenta/direcciones", link: "Gestionar" },
    { icon: Bell, value: unreadCount, label: "Notificaciones nuevas", href: "/mi-cuenta/notificaciones", link: "Ver notificaciones" },
  ];

  return (
    <AccountShell
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Mi cuenta" }]}
      title="Mi cuenta"
      subtitle="Gestiona tus pedidos, direcciones y datos personales."
    >
      <div className="space-y-5">
        <AccountBanner
          icon={<Package size={22} />}
          title={`¡Hola, ${user.firstName}!`}
          text="Bienvenido a tu cuenta. Aquí puedes gestionar tus pedidos y datos personales."
          quote="Gracias por comprar en AlpaRed."
        />

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ icon: Icon, value, label, href, link }) => (
            <div key={label} className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
              <p className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef3ec] dark:bg-[#1b3427]">
                  <Icon size={20} className="text-primary dark:text-[#78c895]" />
                </span>
                <span className="font-heading text-[26px] font-bold">{value}</span>
              </p>
              <p className="mt-2 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">{label}</p>
              <Link href={href} className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-primary hover:underline dark:text-[#78c895]">
                {link}
                <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>

        {/* Pedidos recientes */}
        <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]" aria-label="Mis pedidos recientes">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-[16px] font-bold">Mis pedidos recientes</h2>
            <Link href="/mi-cuenta/pedidos" className="inline-flex items-center gap-1 text-[12px] font-bold text-primary hover:underline dark:text-[#78c895]">
              Ver todos los pedidos
              <ArrowRight size={13} />
            </Link>
          </div>
          <div className="mt-3">
            <OrdersTable orders={recent} />
          </div>
        </section>
      </div>
    </AccountShell>
  );
}
