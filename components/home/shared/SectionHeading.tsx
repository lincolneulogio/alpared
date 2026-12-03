import { cn } from "@/lib/utils";

interface SectionEyebrowProps {
  children: React.ReactNode;
  className?: string;
  align?: "left" | "center";
  dark?: boolean;
}

/** Etiqueta pequeña reutilizable: "— SOBRE PUCA PUNTA" / "● NUESTRAS CATEGORÍAS" */
export function SectionEyebrow({ children, className, align = "left", dark = false }: SectionEyebrowProps) {
  return (
    <p
      className={cn(
        "flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em]",
        align === "center" && "justify-center",
        dark ? "text-accent" : "text-accent",
        className
      )}
    >
      <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
      {children}
    </p>
  );
}

interface SectionHeadingProps {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "left" | "center";
  dark?: boolean;
  className?: string;
}

/** Título de sección reutilizable (eyebrow + h2 + descripción opcional). */
export function SectionHeading({ eyebrow, title, description, align = "left", dark = false, className }: SectionHeadingProps) {
  return (
    <div className={cn(align === "center" ? "text-center" : "text-left", className)}>
      <SectionEyebrow align={align} dark={dark}>
        {eyebrow}
      </SectionEyebrow>
      <h2
        className={cn(
          "mt-2 font-heading text-[28px] leading-[1.15] font-bold text-balance sm:text-4xl",
          dark ? "text-white" : "text-primary dark:text-[#78c895]"
        )}
      >
        {title}
      </h2>
      {description ? (
        <p className={cn("mt-3 max-w-xl text-[14.5px] leading-relaxed text-pretty", dark ? "text-white/70" : "text-text-secondary dark:text-[#a4b0a7]", align === "center" && "mx-auto")}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
