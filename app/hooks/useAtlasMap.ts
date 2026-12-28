"use client";

import { Map, ScaleControl, setWorkerUrl, type ExpressionSpecification, type MapMouseEvent } from "maplibre-gl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { INITIAL_CENTER, INITIAL_ZOOM } from "../lib/atlas/constants";
import { resolveSceneVisibility, sceneOrientation } from "../lib/atlas/mapScene";
import { applyTerrain, type Terrain, PLACE_SELECTED_LAYER_ID, PLACE_SOURCE_ID, PLACE_TIERS, STORY_MAP_STYLE, tierFilter } from "../lib/atlas/mapStyle";
import { applyWater, type Water } from "../lib/atlas/water";
import { positionPlaceCard } from "../lib/atlas/placeCard";
import { addSceneLayers, setSceneRegionHighlight, updateSceneLayers } from "../lib/atlas/sceneLayers";
import type { AtlasLayerVisibility, AtlasMapScene, AtlasSceneCamera, StudioHit, BiblicalPlace } from "../lib/atlas/types";

setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const storyPoints = "story-places";
const majorLabels = "major-place-labels";
const storyLabels = "story-place-labels";
const markerLayers = [...PLACE_TIERS.map(({ id }) => id), storyPoints, PLACE_SELECTED_LAYER_ID];
const markerPriority: Record<string, number> = { major: 1.25, important: 0.5, [PLACE_SELECTED_LAYER_ID]: 1.5 };
const noPlace: ExpressionSpecification = ["==", ["get", "id"], ""];

export type AtlasMapOptions = {
  places: BiblicalPlace[] | null;
  terrain: Terrain;
  water: Water;
  layerVisibility: AtlasLayerVisibility;
  scene: AtlasMapScene | null;
  selectedPlace: BiblicalPlace | null;
  resetVersion: number;
  mobile: boolean;
  readingDrawerRef: React.RefObject<HTMLDivElement | null>;
  placeOverlayRef: React.RefObject<HTMLDivElement | null>;
  anchorPlace: boolean;
  focusSelectedPlace: boolean;
  zoomCommand: { delta: 1 | -1 } | null;
  onMapReady: () => void;
  onBaseStyleError: () => void;
  onExplore: () => void;
  onMapTap: (place: BiblicalPlace | null, hit: StudioHit) => void;
  captureRef?: React.RefObject<(() => AtlasSceneCamera) | null>;
  editing?: boolean;
  editorFocus?: AtlasSceneCamera;
};

export function useAtlasMap({
  editorFocus, captureRef, editing, containerRef, places, terrain, water, layerVisibility, scene, selectedPlace, resetVersion, mobile, readingDrawerRef,
  placeOverlayRef, anchorPlace, focusSelectedPlace, zoomCommand,
  onMapReady, onBaseStyleError, onExplore, onMapTap,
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
        trackResize: false,
        attributionControl: false,
      });
    } catch {
      onBaseStyleError();
      return;
    }
    for (const unit of ["imperial", "metric"] as const) {
      map.addControl(new ScaleControl({ unit, maxWidth: 112 }), "bottom-left");
    }
    mapRef.current = map;
    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(container);
    if (captureRef) {
      captureRef.current = () => ({
        kind: "center", center: map.getCenter().wrap().toArray(),
        zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(),
      });
    } else {
      map.dragRotate.disable();
      map.touchZoomRotate.disableRotation();
    }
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
      resizeObserver.disconnect();
      if (captureRef) captureRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [captureRef, containerRef, onBaseStyleError, onExplore]);

  useEffect(() => {
    if (styleReady && mapRef.current) applyTerrain(mapRef.current, terrain);
  }, [styleReady, terrain]);

  useEffect(() => {
    if (styleReady && mapRef.current) applyWater(mapRef.current, water);
  }, [styleReady, water]);

  // Keep a single listener while the draft, scene and active editing tool change.
  const dispatchTap = useEffectEvent((map: Map, event: MapMouseEvent, place: BiblicalPlace | null) => {
    const hit: StudioHit = { coordinate: event.lngLat.wrap().toArray() };
    if (editing) {
      const { x, y } = event.point;
      const features = map.queryRenderedFeatures([[x - 5, y - 5], [x + 5, y + 5]], {
        layers: ["story-journey", "studio-solid", "studio-dotted", "studio-pins", "studio-pin-labels", "story-region-highlights", "studio-areas", "story-regions"],
      });
      for (const { layer, properties } of features) {
        if (layer.id === "studio-pins" || layer.id === "studio-pin-labels") hit.customId ??= properties.customId;
        else if (layer.id === "studio-solid" || layer.id === "studio-dotted" || layer.id === "story-journey") hit.route ??= properties.routeIndex;
        else if (layer.id === "studio-areas") hit.region ??= properties.areaIndex;
        else hit.region ??= scene?.regions?.findIndex((region) => layer.id === "story-regions"
          ? region.name === properties.name : region.shapePlaceId === properties.placeId);
      }
    }
    onMapTap(place, hit);
  });

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReady || !places) return;
    if (!map.getSource(PLACE_SOURCE_ID)) {
      addSceneLayers(map);
      addPlaceLayers(map, places);
    }
    const byId = new globalThis.Map(places.map((place) => [place.id, place]));
    const findPlace = (event: MapMouseEvent) => {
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
    let activation: ReturnType<typeof setTimeout> | undefined;
    const cancelActivation = () => clearTimeout(activation);
    const cancelOutsideMap = (event: PointerEvent) => {
      if (event.target instanceof Node && !map.getCanvasContainer().contains(event.target)) cancelActivation();
    };
    const select = (event: MapMouseEvent) => {
      cancelActivation();
      if (event.originalEvent.detail > 1) return;
      onExplore();
      const place = findPlace(event);
      // Double-click/tap zoom can begin after MapLibre emits its first click.
      activation = setTimeout(() => dispatchTap(map, event, place ?? null), 300);
    };
    const hover = (event: MapMouseEvent) => {
      map.getCanvas().style.cursor = findPlace(event) ? "pointer" : "";
    };
    map.on("click", select);
    map.on("dragstart", cancelActivation);
    map.on("zoomstart", cancelActivation);
    document.addEventListener("pointerdown", cancelOutsideMap, true);
    map.on("mousemove", hover);
    onMapReady();
    return () => {
      map.off("click", select);
      map.off("dragstart", cancelActivation);
      map.off("zoomstart", cancelActivation);
      document.removeEventListener("pointerdown", cancelOutsideMap, true);
      map.off("mousemove", hover);
      cancelActivation();
    };
  }, [places, styleReady, onMapReady, onExplore, mobile]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !places || !styleReady) return;
    for (const tier of PLACE_TIERS) {
      map.setLayerZoomRange(tier.id, mobile ? tier.mobileMinZoom : tier.minZoom, 24);
    }
  }, [places, styleReady, mobile]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !zoomCommand) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 250;
    map.zoomTo(map.getZoom() + zoomCommand.delta, { duration });
  }, [zoomCommand]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReady || !places) return;
    const show = (layer: string, visible: boolean) => {
      map.setLayoutProperty(layer, "visibility", visible ? "visible" : "none");
    };
    const visibility = resolveSceneVisibility(layerVisibility, scene);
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
    setSceneRegionHighlight(map, scene, visibility.regions);
    const id = selectedPlace?.id ?? "";
    map.setFilter(PLACE_SELECTED_LAYER_ID, ["==", ["get", "id"], id]);
    map.setFilter("selected-geography", ["==", ["get", "placeId"], scene ? "" : id]);
  }, [places, styleReady, scene, layerVisibility, selectedPlace]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && styleReady && places) updateSceneLayers(map, scene, places);
  }, [places, scene, styleReady]);

  useEffect(() => {
    const map = mapRef.current;
    const overlay = placeOverlayRef.current;
    const card = overlay?.firstElementChild;
    const drawer = readingDrawerRef.current;
    if (!map || !styleReady || !overlay || !(card instanceof HTMLElement) || !selectedPlace || !anchorPlace) return;

    const positionCard = () => {
      if (!card.offsetWidth || !card.offsetHeight) return;
      const container = map.getContainer();
      const pin = map.project([selectedPlace.longitude, selectedPlace.latitude]);
      const position = positionPlaceCard(pin, {
        width: container.clientWidth - (drawer?.offsetWidth ?? 0),
        height: container.clientHeight,
      }, { width: card.offsetWidth, height: card.offsetHeight });
      overlay.style.setProperty("--atlas-place-x", `${position.x}px`);
      overlay.style.setProperty("--atlas-place-y", `${position.y}px`);
    };
    positionCard();
    const observer = new ResizeObserver(positionCard);
    observer.observe(card);
    if (drawer) observer.observe(drawer);
    map.on("move", positionCard);
    map.on("resize", positionCard);
    return () => {
      observer.disconnect();
      map.off("move", positionCard);
      map.off("resize", positionCard);
      overlay.style.removeProperty("--atlas-place-x");
      overlay.style.removeProperty("--atlas-place-y");
    };
  }, [anchorPlace, placeOverlayRef, readingDrawerRef, selectedPlace, styleReady]);

  // Search and region previews move the working view without rewriting the saved camera.
  const lastFocus = useRef<AtlasSceneCamera | undefined>(undefined);
  const lastCamera = useRef({ scene: null as AtlasMapScene | null, resetVersion: 0, mobile, focusedPlace: false });
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReady) return;
    const previous = lastCamera.current;
    const sceneChanged = captureRef ? scene?.camera !== previous.scene?.camera : scene !== previous.scene;
    const reset = resetVersion !== previous.resetVersion;
    const shouldFocusPlace = !!selectedPlace && (!anchorPlace || focusSelectedPlace);
    lastCamera.current = { scene, resetVersion, mobile, focusedPlace: shouldFocusPlace };
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800;
    if ((scene?.timeline && (!editorFocus || editorFocus === lastFocus.current)) || (previous.scene?.timeline && !scene && !reset && !selectedPlace)) return;
    if (selectedPlace) {
      if (!shouldFocusPlace) return;
      const width = map.getContainer().clientWidth;
      const horizontalOffset = anchorPlace ? (readingDrawerRef.current?.offsetWidth ?? 0) / 2 : Math.min(200, width / 4);
      const offset: [number, number] = mobile ? [0, -map.getContainer().clientHeight * 0.26] : [-horizontalOffset, 0];
      map.easeTo({
        center: [selectedPlace.longitude, selectedPlace.latitude],
        zoom: Math.max(map.getZoom(), 6.25),
        offset,
        duration,
        ...sceneOrientation(scene?.camera),
      });
    } else if (scene) {
      const locate = editorFocus && editorFocus !== lastFocus.current;
      lastFocus.current = editorFocus;
      if (!locate && !sceneChanged && !reset && previous.mobile === mobile && !previous.focusedPlace) return;
      const camera = locate ? editorFocus : scene.camera;
      const { clientHeight, clientWidth } = map.getContainer();
      const inlinePadding = mobile ? 42 : 30;
      const root = readingDrawerRef.current;
      // A captured editor camera must be stable while writing. Fit bounds and previews
      // to the unobscured viewport once, without following drawer resizes during a pan.
      const exact = !locate && captureRef && editing && camera.kind === "center";
      const top = exact ? 0 : locate ? (mobile ? 166 : 144) : captureRef && mobile ? 114 : 80;
      const sheet = mobile ? root?.querySelector(captureRef ? ".studio-drawer:not([data-closed])" : ".timeline-dock") : null;
      const sheetTop = captureRef && sheet instanceof HTMLElement ? sheet.offsetTop : sheet?.getBoundingClientRect().top;
      const bottom = scene.timeline ? Math.min(clientHeight / 2, mobile ? 250 : 160) : exact ? 0 : mobile
        ? Math.max(0, Math.min(clientHeight - top - 50, clientHeight - (sheetTop || clientHeight * 0.52) + 18))
        : 30;
      const drawerWidth = (side: string) => {
        if (mobile || exact) return 0;
        const width = root?.querySelector<HTMLElement>(".studio-drawer." + side + ":not([data-closed])")?.offsetWidth ?? 0;
        return width ? Math.min(width + 12, clientWidth / 2 - 65) : 0;
      };
      const left = inlinePadding + (captureRef ? drawerWidth("left") : 0);
      const right = inlinePadding + (captureRef ? drawerWidth("right") : mobile ? 0 : root?.offsetWidth ?? 0);
      const orientation = sceneOrientation(camera);
      if (camera.kind === "bounds") {
        map.fitBounds(camera.bounds, {
          padding: { top, right, bottom, left },
          maxZoom: camera.maxZoom ?? map.getMaxZoom(), duration, ...orientation,
        });
      } else {
        map.easeTo({
          center: camera.center, zoom: locate ? Math.max(map.getZoom(), camera.zoom) : camera.zoom, offset: [(left - right) / 2, (top - bottom) / 2],
          duration, ...orientation,
        });
      }
    } else if (reset || sceneChanged) {
      map.easeTo({ center: INITIAL_CENTER, zoom: INITIAL_ZOOM, duration, ...sceneOrientation() });
    }
  }, [editorFocus, captureRef, editing, styleReady, selectedPlace, scene, resetVersion, mobile, readingDrawerRef, anchorPlace, focusSelectedPlace]);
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
