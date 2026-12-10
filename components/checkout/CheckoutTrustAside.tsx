import Image from "next/image";
import { ArrowRight, HeartHandshake, Leaf, Package, ShieldCheck, Truck, Wallet } from "lucide-react";

import { WhatsappIcon } from "@/components/cart";

const PROMISES = [
  { icon: ShieldCheck, title: "Compra segura y confiable", text: "Tu información está protegida y tus datos se utilizan solo para procesar tu pedido." },
  { icon: Package, title: "Disponibilidad confirmada", text: "Verificamos tu pedido con el productor antes de cobrarte." },
  { icon: Wallet, title: "Pago en dos partes", text: "50 % de adelanto al confirmar y 50 % contra entrega." },
  { icon: Truck, title: "Flete incluido", text: "Envío a todo el Perú sin costo adicional." },
  { icon: Leaf, title: "Asesoría personalizada", text: "Te orientamos en tu compra." },
  { icon: HeartHandshake, title: "Proveedores seleccionados", text: "Ovinos y camélidos de los Andes peruanos." },
] as const;

export function CheckoutTrustAside({ whatsapp }: { whatsapp: string }) {
  return (
    <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start" aria-label="Compra protegida">
      {PROMISES.map(({ icon: Icon, title, text }) => (
        <div key={title} className="flex gap-2.5 rounded-xl bg-white p-3.5 shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
          <Icon size={20} className="shrink-0 text-primary" />
          <p className="text-[12px] leading-snug text-[#66736a]">
            <strong className="block text-[12.5px] text-[#17251c]">{title}</strong>
            {text}
          </p>
        </div>
      ))}
      <div className="overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
        <div className="relative h-28">
          <Image src="/images/auth-hero.jpg" alt="Camélidos en los Andes" fill sizes="250px" className="object-cover" />
        </div>
        <div className="p-4">
          <p className="text-[13px] font-bold">¿Tienes alguna consulta?</p>
          <p className="mt-0.5 text-[12px] text-[#66736a]">Escríbenos por WhatsApp y te ayudamos en el proceso de compra.</p>
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-[12.5px] font-bold text-white hover:bg-primary-hover"
          >
            <WhatsappIcon size={15} />
            Chatear ahora
            <ArrowRight size={14} />
          </a>
        </div>
      </div>
    </aside>
  );
}
