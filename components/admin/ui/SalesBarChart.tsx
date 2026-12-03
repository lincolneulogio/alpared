"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatChartSoles, formatPEN } from "@/lib/currency";

export const CHART_TOOLTIP_STYLE = {
  border: "1px solid var(--border)",
  borderRadius: 12,
  backgroundColor: "var(--popover)",
  color: "var(--popover-foreground)",
  fontSize: 12,
} as const;

const AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)" } as const;

/** Gráfico de barras de ventas (S/) por etiqueta; ocupa todo el contenedor. */
export function SalesBarChart({ data, leftMargin = 0 }: { data: { label: string; value: number }[]; leftMargin?: number }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: leftMargin }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis width={72} tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={(v: number) => formatChartSoles(v)} />
        <Tooltip formatter={(v) => [formatPEN(Number(v)), "Ventas"]} contentStyle={CHART_TOOLTIP_STYLE} />
        <Bar dataKey="value" fill="var(--stats-bar)" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
