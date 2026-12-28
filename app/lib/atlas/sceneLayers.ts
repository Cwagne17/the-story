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
    id: "studio-areas", type: "fill", source: sourceId, filter: ["has", "areaIndex"],
    paint: { "fill-color": ["get","color"], "fill-opacity": 0.32 },
  });
  map.addLayer({
    id: "polity-borders", type: "line", source: sourceId, filter: ["has", "polity"],
    paint: { "line-color": ["get", "color"], "line-width": 1.4, "line-opacity": 0.9 },
  });
  map.addLayer({
    id: "story-rivers", type: "line", source: "biblicalGeography", filter: regionFilter([]),
    paint: { "line-color": "#86b4bf", "line-width": 2 },
  });
  map.addLayer({
    id: "story-river-labels", type: "symbol", source: sourceId, filter: ["has", "river"],
    layout: {
      "text-anchor": "right", "text-field": ["get", "name"], "text-size": 12,
      "text-font": ["Noto Sans Regular"], "text-offset": [-0.5, 0],
    },
    paint: { "text-color": "#b8e1eb", "text-halo-color": "#17110c", "text-halo-width": 1.5 },
  });
  map.addLayer({
    id: "story-context-points", type: "circle", source: sourceId, filter: ["has", "context"],
    paint: { "circle-radius": 2.5, "circle-color": "#d2c1a3", "circle-stroke-color": "#17110c", "circle-stroke-width": 1 },
  });
  map.addLayer({
    id: "story-context-labels", type: "symbol", source: sourceId, filter: ["has", "context"],
    layout: {
      "text-field": ["get", "name"], "text-size": 11, "text-font": ["Noto Sans Regular"],
      "text-variable-anchor": ["right", "left", "bottom", "top"], "text-radial-offset": 0.55,
    },
    paint: { "text-color": "#d2c1a3", "text-halo-color": "#17110c", "text-halo-width": 1.5 },
  });
  for (const line of ["dashed", "solid", "dotted"]) {
    map.addLayer({
      id: line === "dashed" ? "story-journey" : "studio-" + line, type: "line", source: sourceId,
      filter: ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get","line"], line]],
      layout: { "line-cap": line === "dotted" ? "round" : "butt" },
      paint: { "line-color": ["coalesce",["get","color"],"#f2d69a"], "line-opacity": 0.85, "line-width": 2,
        ...(line === "solid" ? {} : {"line-dasharray": line === "dotted" ? [0.1, 2.2] : [2,2]}) },
    });
  }
  map.addLayer({
    id:"studio-pins",type:"circle",source:sourceId,filter:["has","customId"],
    paint:{"circle-radius":5,"circle-color":["get","color"],"circle-stroke-width":1,"circle-stroke-color":"#17110c"},
  });
  map.addLayer({
    id:"studio-pin-labels",type:"symbol",source:sourceId,filter:["has","customId"],
    layout:{"text-field":["get","name"],"text-font":["Noto Sans Regular"],"text-size":12,
      "text-variable-anchor":["right","bottom","left","top"],"text-radial-offset":0.75},
    paint:{"text-color":"#f4ead7","text-halo-color":"#17110c","text-halo-width":1.5},
  });
  map.addLayer({
    id: "story-regions", type: "symbol", source: sourceId,
    filter: ["has", "west"],
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Noto Sans Bold"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 3, 9, 6, 13],
      "text-transform": "uppercase",
      "text-letter-spacing": 0.12,
      "text-anchor": ["case", ["get", "west"], "right", "center"],
      "text-offset": ["case", ["get", "west"], ["literal", [-3.4, 0]], ["literal", [0, 0]]],
      "text-allow-overlap": true,
      "text-ignore-placement": false,
    },
    paint: { "text-color": "#f2d69a", "text-halo-color": "#17110c", "text-halo-width": 1.5 },
  });
}

export function setSceneRegionHighlight(map: Map, scene: AtlasMapScene | null, visible: boolean) {
  const ids = visible ? scene?.regions?.flatMap((region) => region.shapePlaceId ? [region.shapePlaceId] : []) ?? [] : [];
  map.setFilter(highlightId, regionFilter(ids));
  const custom = scene?.regions?.filter(r => r.shapePlaceId && r.color) ?? [];
  const tint: ExpressionSpecification = ["case", ...custom.flatMap(r => [
    ["==", ["get","placeId"], r.shapePlaceId!] as ExpressionSpecification, r.color!,
  ]), "#d8ac61"] as ExpressionSpecification;
  map.setPaintProperty(highlightId, "fill-color", custom.length ? tint : "#d8ac61");
}

export function buildSceneFeatures(scene: AtlasMapScene | null, places: readonly (Pick<BiblicalPlace, "id" | "longitude" | "latitude"> & { name?: string })[]) {
  return {
    type: "FeatureCollection" as const,
    features: [
      ...(scene?.regions ?? []).flatMap(({area,color,polity},areaIndex) => area ? [{
        type:"Feature" as const, geometry:area, properties:{areaIndex,...(polity ? {polity} : {}),color:color ?? "#d8ac61"},
      }] : []),
      ...(scene?.customPlaces??[]).map(p=>({
        type:"Feature" as const, geometry:{type:"Point" as const,coordinates:[p.longitude,p.latitude]},
        properties:{customId:p.id,name:p.name,color:scene?.placeColors?.[p.id]??"#f2d69a"},
      })),
      ...resolveSceneRoutes(scene?.routes, scene?.customPlaces ? [...places,...scene.customPlaces] : places).map((coordinates,routeIndex) => ({
        type: "Feature" as const, geometry: { type: "LineString" as const, coordinates }, properties: {routeIndex,line:scene?.routeStyles?.[routeIndex]?.line ?? "dashed",color:scene?.routeStyles?.[routeIndex]?.color??"#f2d69a"},
      })),
      ...(scene?.rivers ?? []).map(({ name, anchor }) => ({
        type: "Feature" as const, geometry: { type: "Point" as const, coordinates: anchor }, properties: { name, river: true },
      })),
      ...(scene?.contextPlaces ?? []).flatMap((item) => {
        const place = "placeId" in item ? places.find(({ id }) => id === item.placeId) : undefined;
        const coordinates = "anchor" in item ? item.anchor : place && [place.longitude, place.latitude];
        const name = item.name ?? place?.name;
        return coordinates && name ? [{
          type: "Feature" as const, geometry: { type: "Point" as const, coordinates }, properties: { name, context: true },
        }] : [];
      }),
      ...(scene?.regions ?? []).filter(r => !r.unavailable).map(({ name, anchor, labelSide }) => ({
        type: "Feature" as const, geometry: { type: "Point" as const, coordinates: anchor }, properties: { name, west: labelSide === "west" },
      })),
    ],
  };
}

export function updateSceneLayers(map: Map, scene: AtlasMapScene | null, places: BiblicalPlace[]) {
  map.setLayoutProperty("story-regions", "text-allow-overlap", !scene?.timeline);
  map.setFilter("story-rivers", regionFilter(scene?.rivers?.map(({ placeId }) => placeId) ?? []));
  map.getSource<GeoJSONSource>(sourceId)?.setData(buildSceneFeatures(scene, places));
}
