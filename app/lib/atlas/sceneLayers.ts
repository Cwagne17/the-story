import type { ExpressionSpecification, GeoJSONSource, Map } from "maplibre-gl";
import { resolveSceneRoutes } from "./mapScene";
import type { AtlasMapScene, BiblicalPlace } from "./types";

// Retain the existing style layer and source IDs for scene overlays.
const sourceId = "story-geography";
const highlightId = "story-region-highlights";
const regionFilter = (ids: string[]): ExpressionSpecification => ["in", ["get", "placeId"], ["literal", ids]];

export function addSceneLayers(map: Map) {
  map.addSource(highlightId, { type: "geojson", data: "/data/story-regions.geojson" });
  map.addLayer({
    id: highlightId, type: "fill", source: highlightId, filter: regionFilter([]),
    paint: { "fill-color": "#d8ac61", "fill-opacity": 0.23 },
  });
  map.addSource(sourceId, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({
    id: "story-journey", type: "line", source: sourceId,
    filter: ["==", ["geometry-type"], "LineString"],
    paint: { "line-color": "#f2d69a", "line-opacity": 0.85, "line-width": 2, "line-dasharray": [2, 2] },
  });
  map.addLayer({
    id: "story-regions", type: "symbol", source: sourceId,
    filter: ["==", ["geometry-type"], "Point"],
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Noto Sans Bold"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 3, 9, 6, 13],
      "text-transform": "uppercase",
      "text-letter-spacing": 0.12,
      "text-anchor": ["case", ["get", "west"], "right", "center"],
      "text-offset": ["case", ["get", "west"], ["literal", [-3.4, 0]], ["literal", [0, 0]]],
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: { "text-color": "#f2d69a", "text-halo-color": "#17110c", "text-halo-width": 1.5 },
  });
}

export function setSceneRegionHighlight(map: Map, scene: AtlasMapScene | null, visible: boolean) {
  const ids = visible ? scene?.regions?.flatMap((region) => region.shapePlaceId ? [region.shapePlaceId] : []) ?? [] : [];
  map.setFilter(highlightId, regionFilter(ids));
}

export function buildSceneFeatures(scene: AtlasMapScene | null, places: readonly Pick<BiblicalPlace, "id" | "longitude" | "latitude">[]) {
  return {
    type: "FeatureCollection" as const,
    features: [
      ...resolveSceneRoutes(scene?.routes, places).map((coordinates) => ({
        type: "Feature" as const, geometry: { type: "LineString" as const, coordinates }, properties: {},
      })),
      ...(scene?.regions ?? []).map(({ name, anchor, labelSide }) => ({
        type: "Feature" as const, geometry: { type: "Point" as const, coordinates: anchor }, properties: { name, west: labelSide === "west" },
      })),
    ],
  };
}

export function updateSceneLayers(map: Map, scene: AtlasMapScene | null, places: BiblicalPlace[]) {
  map.getSource<GeoJSONSource>(sourceId)?.setData(buildSceneFeatures(scene, places));
}
