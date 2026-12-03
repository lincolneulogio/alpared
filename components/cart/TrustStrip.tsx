import { HeartHandshake, Leaf, ShieldCheck, Truck } from "lucide-react";

const ITEMS = [
  { icon: Truck, title: "Flete incluido", subtitle: "Envío a todo el Perú sin costo adicional." },
  { icon: ShieldCheck, title: "Pago seguro", subtitle: "Pagas cuando confirmamos la disponibilidad." },
  { icon: Leaf, title: "Asesoría personalizada", subtitle: "Te orientamos en tu compra." },
  { icon: HeartHandshake, title: "Proveedores seleccionados", subtitle: "Ovinos y camélidos de los Andes peruanos." },
];

/** Franja de garantías, reutilizable en carrito / checkout / confirmación. */
export function TrustStrip() {
  return (
    <section className="border-y border-[#eef0ec] bg-white dark:bg-card dark:border-[#304036]" aria-label="Garantías de compra">
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {ITEMS.map(({ icon: Icon, title, subtitle }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e5e8e3] dark:border-[#304036]">
              <Icon size={19} className="text-primary dark:text-[#78c895]" />
            </span>
            <span>
              <span className="block text-[13px] font-bold text-[#17251c] dark:text-[#e8efe9]">{title}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-[#66736a] dark:text-[#a4b0a7]">{subtitle}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
