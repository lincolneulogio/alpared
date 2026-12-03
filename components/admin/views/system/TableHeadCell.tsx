import { cn } from "@/lib/utils";

const ALIGN = { left: "", center: "text-center", right: "text-right" } as const;

export function TableHeadCell({ align = "left", children }: { align?: keyof typeof ALIGN; children: React.ReactNode }): React.JSX.Element {
  return (
    <th scope="col" className={cn("bg-[#faf8f1] px-3 py-2.5 font-semibold first:rounded-l-lg last:rounded-r-lg dark:bg-muted", ALIGN[align])}>
      {children}
    </th>
  );
}
