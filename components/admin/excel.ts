"use client";

import * as XLSX from "xlsx";
import { format } from "date-fns";

/** Exporta filas a un .xlsx real con fecha en el nombre. */
export function downloadExcel(baseName: string, head: string[], rows: (string | number)[][]) {
  const sheet = XLSX.utils.aoa_to_sheet([head, ...rows]);
  sheet["!cols"] = head.map(() => ({ wch: 22 }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Datos");
  XLSX.writeFile(book, `${baseName}-${format(new Date(), "yyyy-MM-dd")}.xlsx`);
}
