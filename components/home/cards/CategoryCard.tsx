import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Category } from "../data";
import { ArrowCircleButton } from "./ProductCard";

interface CategoryCardProps {
  category: Category;
  className?: string;
}

/** Tarjeta de categoría reutilizable (imagen arriba + icono + texto + flecha). */
export function CategoryCard({ category, className }: CategoryCardProps) {
  const Icon = category.icon;
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_1px_8px_rgba(0,0,0,0.08)] transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]",
        className
      )}
    >
      <Link href={category.href} className="relative block aspect-[16/10] overflow-hidden" aria-label={category.label}>
        <Image
          src={category.imageSrc}
          alt={category.label}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 300px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </Link>
      <div className="flex flex-1 items-center gap-3 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Icon size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[14.5px] font-bold text-[#17251c] dark:text-[#e8efe9]">
            <Link href={category.href} className="hover:text-primary dark:hover:text-[#78c895]">
              {category.label}
            </Link>
          </h3>
          <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#66736a] dark:text-[#a4b0a7]">{category.description}</p>
        </div>
        <ArrowCircleButton label={`Ver ${category.label}`} href={category.href} />
      </div>
    </article>
  );
}
