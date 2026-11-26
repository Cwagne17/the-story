"use client";

import { Map, setWorkerUrl, type ExpressionSpecification, type MapMouseEvent } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { INITIAL_CENTER, INITIAL_ZOOM } from "../lib/atlas/constants";
import { PLACE_SELECTED_LAYER_ID, PLACE_SOURCE_ID, PLACE_TIERS, STORY_MAP_STYLE, tierFilter } from "../lib/atlas/mapStyle";
import { addStoryLayers, setStoryRegionHighlight, updateStoryLayers } from "../lib/atlas/storyLayers";
import type { StoryScene } from "../lib/atlas/stories";
import type { AtlasLayerVisibility, BiblicalPlace } from "../lib/atlas/types";

setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const storyPoints = "story-places";
const majorLabels = "major-place-labels";
const storyLabels = "story-place-labels";
const markerLayers = [...PLACE_TIERS.map(({ id }) => id), storyPoints, PLACE_SELECTED_LAYER_ID];
const markerPriority: Record<string, number> = { major: 1.25, important: 0.5, [PLACE_SELECTED_LAYER_ID]: 1.5 };
const noPlace: ExpressionSpecification = ["==", ["get", "id"], ""];

export type AtlasMapOptions = {
  places: BiblicalPlace[] | null;
  layerVisibility: AtlasLayerVisibility;
  scene: StoryScene | null;
  selectedPlace: BiblicalPlace | null;
  resetVersion: number;
  onMapReady: () => void;
  onBaseStyleError: () => void;
  onExplore: () => void;
  onSelectPlace: (place: BiblicalPlace) => void;
};

export function useAtlasMap({
  containerRef, places, layerVisibility, scene, selectedPlace, resetVersion,
  onMapReady, onBaseStyleError, onExplore, onSelectPlace,
}: AtlasMapOptions & { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const mapRef = useRef<Map | null>(null);
  const [styleReady, setStyleReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let map: Map;
    try {
      map = new Map({
        container,
        style: STORY_MAP_STYLE,
        center: INITIAL_CENTER,
        zoom: INITIAL_ZOOM,
        minZoom: 2,
        maxZoom: 12,
        renderWorldCopies: false,
        attributionControl: false,
      });
    } catch {
      onBaseStyleError();
      return;
    }
    mapRef.current = map;
    map.dragRotate.disable();
    map.touchZoomRotate.disableRotation();
    const explore = (event: { originalEvent?: unknown }) => {
      if (event.originalEvent) onExplore();
    };
    map.on("dragstart", explore);
    map.on("zoomstart", explore);
    map.once("style.load", () => setStyleReady(true));
    map.on("error", (event) => {
      if (!map.isStyleLoaded() && !map.getLayer("background")) onBaseStyleError();
      console.warn("Atlas map resource failed", event.error.message);
    });
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [containerRef, onBaseStyleError, onExplore]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReady || !places) return;
    if (!map.getSource(PLACE_SOURCE_ID)) {
      addStoryLayers(map);
      addPlaceLayers(map, places);
    }
    const byId = new globalThis.Map(places.map((place) => [place.id, place]));
    const findPlace = (event: MapMouseEvent) => {
      const { x, y } = event.point;
      let bestDistance = Infinity;
      let bestPlace: BiblicalPlace | undefined;
      for (const feature of map.queryRenderedFeatures([[x - 8, y - 8], [x + 8, y + 8]], { layers: markerLayers })) {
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
    const select = (event: MapMouseEvent) => {
      onExplore();
      const place = findPlace(event);
      if (place) onSelectPlace(place);
    };
    const hover = (event: MapMouseEvent) => {
      map.getCanvas().style.cursor = findPlace(event) ? "pointer" : "";
    };
    map.on("click", select);
    map.on("mousemove", hover);
    onMapReady();
    return () => {
      map.off("click", select);
      map.off("mousemove", hover);
    };
  }, [places, styleReady, onMapReady, onSelectPlace, onExplore]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReady || !places) return;
    const show = (layer: string, visible: boolean) => {
      map.setLayoutProperty(layer, "visibility", visible ? "visible" : "none");
    };
    for (const { id } of PLACE_TIERS) show(id, !scene && layerVisibility[id]);
    show(majorLabels, !scene && layerVisibility.labels && layerVisibility.major);
    show(storyLabels, !!scene && layerVisibility.labels);
    const proposed: ExpressionSpecification = ["in", ["get", "id"], ["literal", scene?.proposedPlaceIds ?? []]];
    map.setPaintProperty(storyPoints, "circle-color", ["case", proposed, "#594631", "#f2d69a"]);
    map.setPaintProperty(storyPoints, "circle-stroke-color", ["case", proposed, "#f2d69a", "#17110c"]);
    const sceneFilter: ExpressionSpecification = ["in", ["get", "id"], ["literal", scene?.placeIds ?? []]];
    map.setFilter(storyPoints, sceneFilter);
    map.setFilter(storyLabels, sceneFilter);
    const [firstName, ...otherNames] = Object.entries(scene?.placeNames ?? {});
    map.setLayoutProperty(storyLabels, "text-field", firstName
      ? ["match", ["get", "id"], ...firstName, ...otherNames.flat(), ["get", "name"]]
      : ["get", "name"]);
    setStoryRegionHighlight(map, scene, layerVisibility.regions);
    const id = selectedPlace?.id ?? "";
    map.setFilter(PLACE_SELECTED_LAYER_ID, ["==", ["get", "id"], id]);
    map.setFilter("selected-geography", ["==", ["get", "placeId"], scene ? "" : id]);
  }, [places, styleReady, scene, layerVisibility, selectedPlace]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && styleReady && places) updateStoryLayers(map, scene, places);
  }, [places, scene, styleReady]);

  const lastScene = useRef<StoryScene | null>(null);
  const lastReset = useRef(0);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReady) return;
    const sceneChanged = scene !== lastScene.current;
    const reset = resetVersion !== lastReset.current;
    lastScene.current = scene;
    lastReset.current = resetVersion;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800;
    if (selectedPlace) {
      const width = map.getContainer().clientWidth;
      const offset: [number, number] = width < 768 ? [0, -map.getContainer().clientHeight * 0.32] : [-Math.min(200, width / 4), 0];
      map.easeTo({
        center: [selectedPlace.longitude, selectedPlace.latitude],
        zoom: Math.max(map.getZoom(), 6.25),
        offset,
        duration,
      });
    } else if (scene) {
      const { clientHeight, clientWidth } = map.getContainer();
      const mobile = clientWidth < 768;
      const pictureHeight = mobile ? Math.min(clientHeight * 0.48, 396) : 338;
      const inlinePadding = mobile ? 42 : 30;
      map.fitBounds(scene.bounds, {
        padding: { top: 80, right: inlinePadding, bottom: pictureHeight, left: inlinePadding },
        maxZoom: scene.maxZoom ?? 6, duration,
      });
    } else if (reset || sceneChanged) {
      map.easeTo({ center: INITIAL_CENTER, zoom: INITIAL_ZOOM, duration });
    }
  }, [styleReady, selectedPlace, scene, resetVersion]);
}

function addPlaceLayers(map: Map, places: BiblicalPlace[]) {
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
