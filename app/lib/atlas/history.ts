import type { AtlasSceneRegion, Polity } from "./types";

export const formatYear = (year: number) => Math.abs(year) + (year < 0 ? " BCE" : " CE");
export const yearIndex = (year: number) => year > 0 ? year - 1 : year;
export const fromIndex = (index: number) => index >= 0 ? index + 1 : index;

const palette = ["#d8ac61", "#60bab0", "#da8e98", "#81a5ca", "#d47c58", "#b69aca", "#9ec895", "#c3c576"];
export function polityColor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return palette[((hash ^ (hash >>> 16)) >>> 0) % palette.length];
}

export function politiesAt(rows: Polity[], year: number) {
  return rows.filter(row => row.start <= year && year <= row.end)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function resolvePolity(region: AtlasSceneRegion, rows: Polity[]): AtlasSceneRegion {
  if (!region.polity) return region;
  const match = rows.find(row => row.name === region.polity);
  return { ...region, unavailable: !match, area: match?.area, anchor: match?.anchor ?? region.anchor };
}
