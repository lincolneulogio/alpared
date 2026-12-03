"use client";

import { useState, useMemo } from "react";
import { Search, ChevronDown } from "lucide-react";
import { useSiteSnapshot } from "@/lib/site/use-site";
import { cn } from "@/lib/utils";

function getCategoryByOrder(sortOrder: number): string {
  if (sortOrder <= 4) return "Compras y pedidos";
  if (sortOrder <= 8) return "Pagos";
  if (sortOrder <= 12) return "Envíos y entregas";
  return "Ejemplares y productos";
}

export function PublicFaqList() {
  const { faqs } = useSiteSnapshot();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const activeFaqs = useMemo(() => {
    return faqs
      .filter((faq) => faq.active)
      .map((faq) => ({
        ...faq,
        category: getCategoryByOrder(faq.sortOrder),
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [faqs]);

  const categories = useMemo(() => {
    const cats = new Map<string, number>();
    activeFaqs.forEach((faq) => {
      cats.set(faq.category, (cats.get(faq.category) || 0) + 1);
    });
    return Array.from(cats.entries()).sort((a, b) => {
      const order: Record<string, number> = {
        "Compras y pedidos": 1,
        "Pagos": 2,
        "Envíos y entregas": 3,
        "Ejemplares y productos": 4,
      };
      return (order[a[0]] || 99) - (order[b[0]] || 99);
    });
  }, [activeFaqs]);

  const filteredFaqs = useMemo(() => {
    return activeFaqs.filter((faq) => {
      const matchesSearch =
        searchQuery === "" ||
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === null || faq.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [activeFaqs, searchQuery, activeCategory]);

  if (activeFaqs.length === 0) {
    return <p className="mb-3">Pronto publicaremos respuestas a las preguntas más frecuentes.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-[#8b9a92]" />
          <input
            type="search"
            placeholder="Busca por palabra clave..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-[#dde4e0] bg-white py-2.5 pl-10 pr-4 text-sm transition-colors placeholder:text-[#8b9a92] hover:border-[#b5c5be] focus:border-[#164b2d] focus:outline-none dark:border-[#3d4d48] dark:bg-[#1a241f] dark:placeholder:text-[#658b7b] dark:hover:border-[#5a7368] dark:focus:border-[#78c895]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory(null)}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              activeCategory === null
                ? "bg-[#164b2d] text-white dark:bg-[#267747]"
                : "bg-[#f0f3f1] text-[#475467] hover:bg-[#e5ebea] dark:bg-[#243229] dark:text-[#d6e0d9] dark:hover:bg-[#2f4236]"
            )}
          >
            Todas ({activeFaqs.length})
          </button>
          {categories.map(([category, count]) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                activeCategory === category
                  ? "bg-[#164b2d] text-white dark:bg-[#267747]"
                  : "bg-[#f0f3f1] text-[#475467] hover:bg-[#e5ebea] dark:bg-[#243229] dark:text-[#d6e0d9] dark:hover:bg-[#2f4236]"
              )}
            >
              {category} ({count})
            </button>
          ))}
        </div>
      </div>

      {filteredFaqs.length === 0 ? (
        <div className="rounded-lg bg-[#f0f3f1] p-6 text-center dark:bg-[#1a241f]">
          <p className="text-[#475467] dark:text-[#b5c5be]">
            No encontramos preguntas que coincidan con tu búsqueda. Intenta con otros términos.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {categories.map((c) => {
            const categoryFaqs = filteredFaqs.filter((f) => f.category === c[0]);
            if (categoryFaqs.length === 0) return null;

            return (
              <div key={c[0]}>
                <h2 className="mb-3 mt-6 font-heading text-lg font-bold text-[#17251c] first:mt-0 dark:text-[#e8efe9]">
                  {c[0]}
                </h2>
                <div className="divide-y divide-[#dde4e0] rounded-lg border border-[#dde4e0] bg-white dark:divide-[#3d4d48] dark:border-[#3d4d48] dark:bg-[#1a241f]">
                  {categoryFaqs.map((faq) => {
                    const isOpen = expandedId === faq.id;
                    return (
                      <div key={faq.id} className="border-b-0 last:border-b-0">
                        <button
                          onClick={() => setExpandedId(isOpen ? null : faq.id)}
                          className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-[#f9faf9] dark:hover:bg-[#252f2a]"
                          aria-expanded={isOpen}
                        >
                          <span className="flex-1 font-medium text-[#17251c] dark:text-[#e8efe9]">
                            {faq.question}
                          </span>
                          <ChevronDown
                            size={20}
                            className={cn(
                              "shrink-0 text-[#8b9a92] transition-transform dark:text-[#658b7b]",
                              isOpen && "rotate-180"
                            )}
                          />
                        </button>
                        {isOpen && (
                          <div className="border-t border-[#dde4e0] bg-[#faf8f1] px-4 py-3.5 text-[#475467] dark:border-[#3d4d48] dark:bg-[#0f1714] dark:text-[#b5c5be]">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PublicLegalText({ field }: { field: "terms" | "privacy" | "shippingInfo" }) {
  const { content } = useSiteSnapshot();
  const text = content[field];
  return <p className="whitespace-pre-line">{text}</p>;
}

