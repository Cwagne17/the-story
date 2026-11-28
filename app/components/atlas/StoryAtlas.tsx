"use client";

import { useCallback, useEffect, useState } from "react";
import { useAtlasController } from "../../hooks/useAtlasController";
import { usePlaceDetails } from "../../hooks/usePlaceDetails";
import { loadPlaces } from "../../lib/atlas/data";
import type { BiblicalPlace } from "../../lib/atlas/types";
import { AtlasIntro } from "./AtlasIntro";
import { AtlasMap } from "./AtlasMap";
import { AtlasTopBar } from "./AtlasTopBar";
import { MapCredits } from "./MapCredits";
import { PlaceDrawer } from "./PlaceDrawer";
import { TimelineDock } from "./TimelineDock";

const storiesEnabled = process.env.NEXT_PUBLIC_ATLAS_STORIES === "1";

export default function StoryAtlas() {
  const controller = useAtlasController();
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

  const { dismissIntro, setSearchOpen, setPanel, searchOpen, panel, closePlace, closeStory, selectScene, storyView, selectedPlace } = controller;
  const scene = storiesEnabled ? storyView?.scene ?? null : null;
  const openSearch = useCallback(() => {
    setPanel(null);
    setSearchOpen(true);
    dismissIntro();
  }, [setPanel, setSearchOpen, dismissIntro]);
  const closeSearch = useCallback(() => setSearchOpen(false), [setSearchOpen]);
  const toggleStories = () => {
    setSearchOpen(false);
    setPanel(panel === "stories" ? null : "stories");
    dismissIntro();
  };
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (searchOpen) closeSearch();
        else if (panel) setPanel(null);
        else if (selectedPlace) closePlace();
        else if (scene) closeStory();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeSearch, setPanel, searchOpen, panel, closePlace, closeStory, scene, selectedPlace]);

  return (
    <main className="atlas-shell">
      <AtlasMap places={places} layerVisibility={controller.layerVisibility} selectedPlace={selectedPlace}
        scene={scene} resetVersion={controller.resetVersion} onMapReady={onMapReady}
        onBaseStyleError={onBaseStyleError} onExplore={dismissIntro} onSelectPlace={controller.selectPlace} />
      <div className={`atlas-wash ${controller.introVisible ? "is-visible" : ""}`} aria-hidden="true" />
      <AtlasIntro visible={controller.introVisible} onExplore={dismissIntro} />
      <AtlasTopBar
        onReset={controller.reset} menuOpen={panel === "menu"} visibility={controller.layerVisibility}
        onLayerToggle={controller.toggleLayer} storyOpen={!!scene} hasRegionShading={!!scene?.regions?.some((region) => region.shapePlaceId)}
        onMenuToggle={() => { setSearchOpen(false); setPanel(panel === "menu" ? null : "menu"); dismissIntro(); }}
        search={{
          open: searchOpen, places, dataFailed, onSelect: controller.selectPlace,
          onStory: storiesEnabled ? selectScene : undefined,
          onOpen: openSearch, onClose: closeSearch,
        }}
      />
      {(dataFailed || status !== "ready") && (
        <div className={`atlas-status ${dataFailed || status === "style-error" ? "is-error" : ""}`}
          role={dataFailed || status === "style-error" ? "alert" : "status"}>
          {dataFailed ? "Biblical atlas data could not load."
            : status === "style-error" ? "The map could not load. Place search is still available." : "Loading atlas…"}
        </div>
      )}
      {controller.introVisible && <p className="atlas-startup-credits"><MapCredits /></p>}
      {storiesEnabled && !controller.introVisible && !selectedPlace && <TimelineDock catalogOpen={panel === "stories"} view={storyView}
        places={scene?.placeIds.flatMap((id) => places?.find((place) => place.id === id) ?? []) ?? []}
        onToggleCatalog={toggleStories} onCloseStory={closeStory}
        onSelect={selectScene} onPlaceSelect={controller.selectPlace} />}
      <PlaceDrawer key={selectedPlace?.id} place={selectedPlace} detail={placeDetails.detail}
        detailStatus={placeDetails.status} onClose={closePlace} />
    </main>
  );
}
