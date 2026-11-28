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
