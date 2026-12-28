import type { Map, MapMouseEvent, ExpressionSpecification } from "maplibre-gl";
import { PLACE_SELECTED_LAYER_ID, PLACE_SOURCE_ID, PLACE_TIERS, tierFilter } from "./mapStyle";
import type { AtlasLayerVisibility, AtlasMapScene, BiblicalPlace } from "./types";

const storyPoints = "story-places";
const majorLabels = "major-place-labels";
const storyLabels = "story-place-labels";
const markerLayers = [...PLACE_TIERS.map(({ id }) => id), storyPoints, PLACE_SELECTED_LAYER_ID];
const markerPriority: Record<string, number> = { major: 1.25, important: 0.5, [PLACE_SELECTED_LAYER_ID]: 1.5 };
const noPlace: ExpressionSpecification = ["==", ["get", "id"], ""];

export function addPlaceLayers(map: Map, places: BiblicalPlace[]) {
  map.addSource(PLACE_SOURCE_ID, {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: places.map((place) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [place.longitude, place.latitude] },
        properties: { id: place.id, name: place.name, verseCount: place.verseCount },
      })),
    },
  });

  for (const tier of [...PLACE_TIERS].reverse()) {
    map.addLayer({
      id: tier.id, type: "circle", source: PLACE_SOURCE_ID, minzoom: tier.minZoom,
      filter: tierFilter(tier),
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, tier.radius, 11, tier.radius + 2.8],
        "circle-color": tier.color, "circle-opacity": tier.opacity,
        "circle-stroke-color": "#17110c", "circle-stroke-width": 0.65,
      },
    });
  }

  map.addLayer({
    id: storyPoints, type: "circle", source: PLACE_SOURCE_ID, filter: noPlace,
    paint: { "circle-radius": 5, "circle-color": "#f2d69a", "circle-stroke-width": 1, "circle-stroke-color": "#17110c" },
  });
  map.addLayer({
    id: PLACE_SELECTED_LAYER_ID, type: "circle", source: PLACE_SOURCE_ID, filter: noPlace,
    paint: { "circle-radius": 11, "circle-color": "#f2d69a", "circle-opacity": 0.35, "circle-stroke-color": "#f2d69a", "circle-stroke-width": 1.5 },
  });

  for (const id of [majorLabels, storyLabels]) {
    map.addLayer({
      id, type: "symbol", source: PLACE_SOURCE_ID,
      filter: id === storyLabels ? noPlace : tierFilter(PLACE_TIERS[0]),
      layout: {
        "text-field": ["get", "name"], "text-font": ["Noto Sans Regular"], "text-size": 12,
        ...(id === storyLabels
          ? { "text-variable-anchor": ["right", "bottom", "left", "top"], "text-radial-offset": 0.75, "text-padding": 2 }
          : { "text-anchor": "top", "text-offset": [0, 0.85], "text-padding": 5 }),
      },
      paint: { "text-color": "#f4ead7", "text-halo-color": "#17110c", "text-halo-width": 1.5 },
    });
  }
}

export function createMarkerPicker(map: Map, places: BiblicalPlace[], mobile: boolean) {
  const byId = new globalThis.Map(places.map((place) => [place.id, place]));
  return (event: MapMouseEvent) => {
    const { x, y } = event.point;
    let bestDistance = Infinity;
    let bestPlace: BiblicalPlace | undefined;
    const radius = mobile ? 11 : 8;
    for (const feature of map.queryRenderedFeatures([[x - radius, y - radius], [x + radius, y + radius]], { layers: markerLayers })) {
      const place = byId.get(feature.properties.id);
      if (!place) continue;
      const point = map.project([place.longitude, place.latitude]);
      // Where points nearly coincide, favor the visible marker drawn on top.
      const distance = point.dist(event.point) - (markerPriority[feature.layer.id] ?? 0);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestPlace = place;
      }
    }
    return bestPlace;
  };
}

export function updateMarkerLayers(map: Map, visibility: AtlasLayerVisibility, scene: AtlasMapScene | null) {
  const show = (layer: string, visible: boolean) => {
    map.setLayoutProperty(layer, "visibility", visible ? "visible" : "none");
  };
  for (const { id } of PLACE_TIERS) show(id, visibility[id]);
  show(majorLabels, visibility.labels && visibility.major);
  show("story-context-labels", visibility.labels);
  show("story-river-labels", visibility.labels);
  show(storyLabels, !!scene && visibility.labels);
  const proposed: ExpressionSpecification = ["in", ["get", "id"], ["literal", scene?.proposedPlaceIds ?? []]];
  const color: ExpressionSpecification = ["case", proposed, "#594631", "#f2d69a"];
  const [firstTint, ...tints] = Object.entries(scene?.placeColors ?? {});
  map.setPaintProperty(storyPoints, "circle-color", firstTint
    ? ["match", ["get","id"], ...firstTint, ...tints.flat(), color] : color);
  map.setPaintProperty(storyPoints, "circle-stroke-color", ["case", proposed, "#f2d69a", "#17110c"]);
  const sceneFilter: ExpressionSpecification = ["in", ["get", "id"], ["literal", scene?.placeIds ?? []]];
  map.setFilter(storyPoints, sceneFilter);
  map.setFilter(storyLabels, sceneFilter);
  const [firstName, ...otherNames] = Object.entries(scene?.placeNames ?? {});
  map.setLayoutProperty(storyLabels, "text-field", firstName
    ? ["match", ["get", "id"], ...firstName, ...otherNames.flat(), ["get", "name"]]
    : ["get", "name"]);
}
