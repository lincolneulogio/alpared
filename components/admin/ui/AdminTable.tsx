import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminTable({ head, children, minWidth = 720 }: { head: string[]; children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[12.5px]" style={{ minWidth }}>
        <thead>
          <tr className="text-[#66736a] dark:text-muted-foreground">
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={cn(
                  "bg-[#faf8f1] px-3 py-2.5 font-semibold whitespace-nowrap dark:bg-muted",
                  i === 0 && "first:rounded-l-lg",
                  i === head.length - 1 && "last:rounded-r-lg"
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eef0ec] dark:divide-border">{children}</tbody>
      </table>
    </div>
  );
}
