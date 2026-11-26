"use client";

import { useCallback, useEffect, useState } from "react";
import { useAtlasController } from "../../hooks/useAtlasController";
import { usePlaceDetails } from "../../hooks/usePlaceDetails";
import { loadPlaces } from "../../lib/atlas/data";
import type { BiblicalPlace } from "../../lib/atlas/types";
import { AtlasControls } from "./AtlasControls";
import { AtlasIntro } from "./AtlasIntro";
import { AtlasMap } from "./AtlasMap";
import { AtlasTopBar } from "./AtlasTopBar";
import { PlaceDrawer } from "./PlaceDrawer";
import { TimelineDock } from "./TimelineDock";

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

  const { dismissIntro, setSearchOpen, setPanel, searchOpen, panel, closePlace, selectScene, scene, selectedPlace } = controller;
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPanel(null);
        setSearchOpen(true);
        dismissIntro();
      } else if (event.key === "Escape") {
        if (searchOpen) setSearchOpen(false);
        else if (panel) setPanel(null);
        else if (selectedPlace) closePlace();
        else if (scene) selectScene(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dismissIntro, setSearchOpen, setPanel, searchOpen, panel, closePlace, selectScene, scene, selectedPlace]);

  return (
    <main className={`atlas-shell ${selectedPlace ? "has-place" : ""}`}>
      <AtlasMap places={places} layerVisibility={controller.layerVisibility} selectedPlace={selectedPlace}
        scene={scene} resetVersion={controller.resetVersion} onMapReady={onMapReady}
        onBaseStyleError={onBaseStyleError} onExplore={dismissIntro} onSelectPlace={controller.selectPlace} />
      <div className={`atlas-wash ${controller.introVisible ? "is-visible" : ""}`} aria-hidden="true" />
      <AtlasIntro visible={controller.introVisible} onExplore={dismissIntro} />
      <AtlasTopBar
        onReset={controller.reset} panel={panel} visibility={controller.layerVisibility}
        onLayerToggle={controller.toggleLayer} storyOpen={!!scene}
        onPanelToggle={(next) => { setSearchOpen(false); setPanel(panel === next ? null : next); }}
        search={{
          open: searchOpen, places, dataFailed, onSelect: controller.selectPlace, onStory: controller.openStory,
          onToggle: () => { setPanel(null); setSearchOpen(!searchOpen); dismissIntro(); },
        }}
      />
      <AtlasControls onReset={controller.reset} />
      {(dataFailed || status !== "ready") && (
        <div className={`atlas-status ${dataFailed || status === "style-error" ? "is-error" : ""}`}
          role={dataFailed || status === "style-error" ? "alert" : "status"}>
          {dataFailed ? "Biblical atlas data could not load."
            : status === "style-error" ? "The map could not load. Place search is still available." : "Loading atlas…"}
        </div>
      )}
      {scene && !selectedPlace && <TimelineDock scene={scene} places={places?.filter((place) => scene.placeIds.includes(place.id)) ?? []}
        onSelect={selectScene} onPlaceSelect={controller.selectPlace} />}
      <PlaceDrawer key={selectedPlace?.id} place={selectedPlace} detail={placeDetails.detail}
        detailStatus={placeDetails.status} onClose={closePlace} />
    </main>
  );
}
