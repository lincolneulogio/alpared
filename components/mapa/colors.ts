import type { ShippingZoneId } from "@/lib/site/types";

const ZONE_FILL: Record<ShippingZoneId, { light: string; dark: string }> = {
  centro: { light: "#164b2d", dark: "#1f6b40" },
  "lima-callao": { light: "#2f6d45", dark: "#3d8a5c" },
  resto: { light: "#c6ad62", dark: "#8a7340" },
  recojo: { light: "#efe8d4", dark: "#3a463c" },
};

export function zoneFill(zoneId: ShippingZoneId, dark: boolean): string {
  const palette = ZONE_FILL[zoneId];
  return dark ? palette.dark : palette.light;
}

export function revenueFill(value: number, max: number, dark: boolean): string {
  if (value <= 0 || max <= 0) return dark ? "#243029" : "#efe8d4";
  const ratio = Math.sqrt(value / max);
  const from = dark ? [36, 48, 41] : [239, 232, 212];
  const to = dark ? [120, 200, 149] : [22, 75, 45];
  const mixed = from.map((channel, index) => Math.round(channel + (to[index] - channel) * ratio));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

export const EMPTY_MAP_FILL = { light: "#efe8d4", dark: "#243029" } as const;
