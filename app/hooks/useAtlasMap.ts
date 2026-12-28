import { Map, ScaleControl, setWorkerUrl, type MapMouseEvent } from "maplibre-gl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { INITIAL_CENTER, INITIAL_ZOOM } from "../lib/atlas/constants";
import { resolveSceneVisibility, sceneOrientation } from "../lib/atlas/mapScene";
import { applyTerrain, type Terrain, PLACE_SELECTED_LAYER_ID, PLACE_SOURCE_ID, PLACE_TIERS, STORY_MAP_STYLE } from "../lib/atlas/mapStyle";
import { addPlaceLayers, createMarkerPicker, updateMarkerLayers } from "../lib/atlas/markerLayers";
import { applyWater, type Water } from "../lib/atlas/water";
import { positionPlaceCard } from "../lib/atlas/placeCard";
import { addSceneLayers, setSceneRegionHighlight, updateSceneLayers } from "../lib/atlas/sceneLayers";
import type { AtlasLayerVisibility, AtlasMapScene, AtlasSceneCamera, StudioHit, BiblicalPlace } from "../lib/atlas/types";

setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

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
    const findPlace = createMarkerPicker(map, places, mobile);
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
    const visibility = resolveSceneVisibility(layerVisibility, scene);
    updateMarkerLayers(map, visibility, scene);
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
    if (scene?.timeline || (previous.scene?.timeline && !scene && !reset && !selectedPlace)) return;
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
      const bottom = exact ? 0 : mobile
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
