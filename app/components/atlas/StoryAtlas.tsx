"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAtlasMobile } from "../../hooks/useAtlasMobile";
import { useAtlasController } from "../../hooks/useAtlasController";
import { usePlaceDetails } from "../../hooks/usePlaceDetails";
import { loadPlaces } from "../../lib/atlas/data";
import { resolveSceneVisibility } from "../../lib/atlas/mapScene";
import type { BiblicalPlace } from "../../lib/atlas/types";
import { AtlasIntro } from "./AtlasIntro";
import { AtlasMap } from "./AtlasMap";
import { AtlasMobileNav } from "./AtlasMobileNav";
import { MobileSearchSheet } from "./MobileSearchSheet";
import { AtlasTopBar } from "./AtlasTopBar";
import { MapCredits } from "./MapCredits";
import { PlaceDrawer } from "./PlaceDrawer";
import { ScriptureReader } from "./ScriptureReader";
import { TimelineDock } from "./TimelineDock";

const storiesEnabled = process.env.NEXT_PUBLIC_ATLAS_STORIES === "1";

export default function StoryAtlas() {
  const controller = useAtlasController();
  const mobile = useAtlasMobile();
  const placeDetails = usePlaceDetails(controller.selectedPlace);
  const [places, setPlaces] = useState<BiblicalPlace[] | null>(null);
  const [dataFailed, setDataFailed] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "style-error">("loading");
  const onMapReady = useCallback(() => setStatus("ready"), []);
  const onBaseStyleError = useCallback(() => setStatus("style-error"), []);

  useEffect(() => {
    const request = new AbortController();
    void loadPlaces(request.signal).then(setPlaces).catch(() => {
      if (!request.signal.aborted) setDataFailed(true);
    });
    return () => request.abort();
  }, []);

  const { dismissIntro, overlay, closeOverlay, openSearch, closePlace, closeStory, selectScene, storyView, selectedPlace } = controller;
  const { scripture, openScripture, closeScripture } = controller;
  const scriptureTrigger = useRef<HTMLButtonElement | null>(null);
  const readScripture = (reference: string, trigger: HTMLButtonElement) => {
    scriptureTrigger.current = trigger;
    openScripture(reference);
  };
  useEffect(() => {
    if (scripture) return;
    scriptureTrigger.current?.focus({ preventScroll: true });
    scriptureTrigger.current = null;
  }, [scripture]);
  const scene = storiesEnabled ? storyView?.scene ?? null : null;
  const mapScene = scene?.map ?? null;
  const search = {
    open: overlay === "search", places, dataFailed, onSelect: controller.selectPlace,
    onStory: storiesEnabled ? selectScene : undefined, onOpen: openSearch, onClose: closeOverlay,
  };
  // Keep Safari's search input focus inside the tap that opens the dialog.
  const openMobileSearch = () => flushSync(openSearch);
  const toggleStories = () => controller.toggleOverlay("stories");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (scripture) closeScripture();
      else if (overlay) closeOverlay();
      else if (selectedPlace) closePlace();
      else if (scene) closeStory();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [scripture, closeScripture, overlay, closeOverlay, closePlace, closeStory, scene, selectedPlace]);

  return (
    <main className="atlas-shell" data-map-status={dataFailed ? "data-error" : status} onPointerDown={(event) => {
      if (overlay && !(event.target as Element).closest("[data-atlas-overlay]")) closeOverlay();
    }}>
      <AtlasMap places={places} layerVisibility={controller.layerVisibility} selectedPlace={selectedPlace}
        mobile={mobile} zoomCommand={controller.zoomCommand}
        scene={mapScene} resetVersion={controller.resetVersion} onMapReady={onMapReady}
        onBaseStyleError={onBaseStyleError} onExplore={dismissIntro} onMapTap={controller.onMapTap} />
      <div className={`atlas-wash ${controller.introVisible ? "is-visible" : ""}`} aria-hidden="true" />
      <AtlasIntro visible={controller.introVisible} onExplore={dismissIntro} />
      <AtlasTopBar mobile={mobile} onReset={controller.reset} overlay={overlay}
        visibility={resolveSceneVisibility(controller.layerVisibility, mapScene)} hiddenLayers={mapScene?.hiddenLayers}
        onLayerToggle={controller.toggleLayer} storyOpen={!!scene} hasRegionShading={!!mapScene?.regions?.some((region) => region.shapePlaceId)}
        onToggle={controller.toggleOverlay} onZoom={controller.zoom} search={search} />
      {mobile && !controller.introVisible && <AtlasMobileNav storiesEnabled={storiesEnabled}
        destination={overlay === "search" ? "search" : overlay === "stories" || scene ? "stories" : "explore"}
        explore={controller.explore} search={openMobileSearch} stories={toggleStories} />}
      {mobile && search.open && <MobileSearchSheet {...search} />}
      {(dataFailed || status !== "ready") && (
        <div className={`atlas-status ${dataFailed || status === "style-error" ? "is-error" : ""}`}
          role={dataFailed || status === "style-error" ? "alert" : "status"}>
          {dataFailed ? "Biblical atlas data could not load."
            : status === "style-error" ? "The map could not load. Place search is still available." : "Loading atlas…"}
        </div>
      )}
      {controller.introVisible && <p className="atlas-startup-credits"><MapCredits /></p>}
      {storiesEnabled && !controller.introVisible && !selectedPlace && overlay !== "search" && <div hidden={!!scripture}><TimelineDock mobile={mobile} catalogOpen={overlay === "stories"} view={storyView}
        places={mapScene?.placeIds?.flatMap((id) => places?.find((place) => place.id === id) ?? []) ?? []}
        onToggleCatalog={toggleStories} onCloseStory={closeStory}
        onSelect={selectScene} onPlaceSelect={controller.selectPlace} onRead={readScripture} /></div>}
      <div hidden={!!scripture}><PlaceDrawer key={selectedPlace?.id} place={selectedPlace} detail={placeDetails.detail}
        detailStatus={placeDetails.status} mobile={mobile} onRead={readScripture} onClose={closePlace} /></div>
      {scripture && <ScriptureReader key={scripture} value={scripture} mobile={mobile} fromPlace={!!selectedPlace} onClose={closeScripture} />}
    </main>
  );
}
