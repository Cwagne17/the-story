import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";
import style from "../../../public/maps/ancient-atlas.json";
import type { AtlasLayerVisibility } from "./types";

export const STORY_MAP_STYLE = style as StyleSpecification;
export const PLACE_SOURCE_ID = "biblicalPlaces";
export const PLACE_SELECTED_LAYER_ID = "selected-biblical-place";

export const PLACE_TIERS = [
  { id: "major", label: "Major places", minZoom: 0, mobileMinZoom: 0, minimum: 120, maximum: Infinity, radius: 4.1, color: "#f2d69a", opacity: 1 },
  { id: "important", label: "Important places", minZoom: 0, mobileMinZoom: 4.25, minimum: 18, maximum: 120, radius: 2.6, color: "#d8ac61", opacity: 0.9 },
  { id: "minor", label: "Minor places", minZoom: 6, mobileMinZoom: 7.25, minimum: 0, maximum: 18, radius: 1.6, color: "#c79a50", opacity: 0.76 },
] as const satisfies ReadonlyArray<{ id: Exclude<keyof AtlasLayerVisibility, "labels"> } & Record<string, string | number>>;

export function tierFilter(tier: (typeof PLACE_TIERS)[number]): ExpressionSpecification {
  return tier.id === "major"
    ? [">=", ["get", "verseCount"], tier.minimum]
    : ["all", [">=", ["get", "verseCount"], tier.minimum], ["<", ["get", "verseCount"], tier.maximum]];
}

export const terrainNames = { A: "Subtle parchment", B: "Hand-colored atlas", C: "Rich relief" };
export type Terrain = keyof typeof terrainNames;

// B lives in the canonical style. Adjust only paint so switching keeps the camera and overlays.
export function applyTerrain(map: import("maplibre-gl").Map, terrain: Terrain) {
  function paint(id: string, key: "raster-saturation" | "raster-opacity" | "fill-opacity" | "line-opacity" | "hillshade-exaggeration", subtle: number | ExpressionSpecification, rich: number | ExpressionSpecification) {
    const layer = style.layers.find((layer) => layer.id === id)!;
    const original = layer.paint[key] as number | ExpressionSpecification;
    map.setPaintProperty(id, key, terrain === "B" ? original : terrain === "A" ? subtle : rich);
  }
  function fade(mid: number, low: number, medium: number, high: number): ExpressionSpecification {
    return ["interpolate", ["linear"], ["zoom"], mid - 5, low, mid, medium, 12, high];
  }
  paint("relief", "raster-saturation", -0.64, 0.65);
  paint("relief", "raster-opacity", fade(8, 0.4, 0.31, 0.18), fade(8, 0.76, 0.66, 0.4));
  paint("land", "fill-opacity", fade(9, 0.1, 0.2, 0.15), fade(9, 0.28, 0.54, 0.42));
  paint("river-wash", "line-opacity", 0.12, 0.46);
  paint("ridges", "hillshade-exaggeration", 0.27, 0.65);
}
