import Image from "next/image";
import { Leaf, Mountain, Truck } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

const features = [
  {
    icon: Leaf,
    title: "Compra segura",
    description: "Pagas cuando confirmamos tu pedido",
  },
  {
    icon: Mountain,
    title: "Proveedores seleccionados",
    description: "Ovinos y camélidos de los Andes",
  },
  {
    icon: Truck,
    title: "Flete incluido",
    description: "Envíos a todo el Perú",
  },
];

export function AuthBrandPanel() {
  return (
    <div
      className={[
        // Mobile: full width, fixed height, rounded bottom corners
        "relative flex w-full flex-col overflow-hidden",
        "h-[320px] rounded-b-[2rem]",
        // Tablet (md): taller
        "md:h-[400px]",
        // Desktop (lg+): side-by-side, full height, rounded right corners only
        "lg:h-auto lg:w-[48%] lg:flex-none lg:rounded-b-none lg:rounded-r-[2.5rem]",
        "xl:w-[50%]",
      ].join(" ")}
    >
      {/* Background photo */}
      <Image
        src="/images/auth-hero.jpg"
        alt="Camélidos en los Andes peruanos"
        fill
        className="object-cover object-[60%_40%] lg:object-[60%_center]"
        priority
        sizes="(max-width: 1023px) 100vw, (min-width: 1280px) 50vw, 48vw"
      />

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/15 to-black/65" />

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col justify-between p-5 min-[400px]:p-7 sm:p-9 lg:p-10 xl:p-12">

        {/* Brand label — top */}
        <div className="flex items-center gap-2.5">
          <BrandLogo size={28} />
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/90 sm:text-[11px]">
            AlpaRed
          </span>
        </div>

        {/* Main content block — lifted from the very bottom via pb */}
        <div className="space-y-4 pb-2 lg:pb-6 xl:pb-4">
          {/* Headline + subtitle */}
          <div className="space-y-2">
            <h2 className="font-outfit text-[28px] font-bold leading-[1.1] text-white drop-shadow-sm sm:text-[34px] lg:text-[38px] xl:text-[44px]">
              Lo mejor
              <br />
              de nuestras
              <br />
              tierras
            </h2>
            <p className="max-w-[280px] text-[13px] leading-relaxed text-white/80 sm:text-[14px] lg:max-w-[320px] lg:text-[15px]">
              Ovinos y camélidos de alta calidad, directamente
              desde AlpaRed.
            </p>
          </div>

          {/* Feature items — hidden on mobile (too small), show from sm+ */}
          <ul className="hidden space-y-3 sm:block lg:space-y-4">
            {features.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#064B38] shadow-md lg:h-9 lg:w-9">
                  <Icon size={14} className="text-[#EBA61A] lg:size-[16px]" />
                </span>
                <div>
                  <p className="text-[12.5px] font-semibold leading-snug text-white drop-shadow-sm lg:text-[13.5px]">
                    {title}
                  </p>
                  <p className="text-[11px] text-white/65 lg:text-[12px]">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
