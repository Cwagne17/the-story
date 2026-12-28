"use client";

import { lazy, Suspense, useMemo, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAtlasMobile } from "../../hooks/useAtlasMobile";
import { useAtlasController } from "../../hooks/useAtlasController";
import { usePlaceDetails } from "../../hooks/usePlaceDetails";
import { terrainNames, type Terrain } from "../../lib/atlas/mapStyle";
import { waterNames } from "../../lib/atlas/water";
import { loadPlaces } from "../../lib/atlas/data";
import { HistoryTimeline } from "./HistoryTimeline";
import { usePolities } from "../../hooks/usePolities";
import { polityColor } from "../../lib/atlas/history";
import { regionCamera } from "../../lib/atlas/mapScene";
import { INITIAL_CENTER, INITIAL_ZOOM, STORY_HIDDEN_LAYERS } from "../../lib/atlas/constants";
import type { AtlasMapScene, AtlasSceneCamera, BiblicalPlace } from "../../lib/atlas/types";
import { StudioFeature } from "./StudioFeature";
import { AtlasIntro } from "./AtlasIntro";
import { AtlasMap } from "./AtlasMap";
import { AtlasMobileNav } from "./AtlasMobileNav";
import { MobileSearchSheet } from "./MobileSearchSheet";
import { AtlasTopBar } from "./AtlasTopBar";
import { MapCredits } from "./MapCredits";
import { PlaceDrawer } from "./PlaceDrawer";
import { ScriptureReader } from "./ScriptureReader";
import { TimelineDock } from "./TimelineDock";



const Studio = lazy(() => import("../studio/Studio"));
const studioEnabled = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_STORY_STUDIO === "1";

const storiesEnabled = studioEnabled || process.env.NEXT_PUBLIC_ATLAS_STORIES === "1";

export default function StoryAtlas() {
  const [menu, setMenu] = useState(false);
  const [studio, setStudio] = useState(false);
  const controller = useAtlasController();
  const mobile = useAtlasMobile();
  const placeDetails = usePlaceDetails(controller.selectedPlace);
  const [places, setPlaces] = useState<BiblicalPlace[] | null>(null);
  const [dataFailed, setDataFailed] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "style-error">("loading");
  const [preview, setPreview] = useState<{ mode: "terrain" | "water"; id: Terrain } | null>(null);
  const names = preview?.mode === "water" ? waterNames : terrainNames;
  const onMapReady = useCallback(() => {
    setStatus("ready");
    const params = new URLSearchParams(window.location.search);
    const mode = params.has("water") ? "water" : "terrain";
    const option = params.get(mode)?.toUpperCase();
    if (option === "A" || option === "B" || option === "C") setPreview({ mode, id: option });
  }, []);
  const onBaseStyleError = useCallback(() => setStatus("style-error"), []);

  useEffect(() => {
    const request = new AbortController();
    void loadPlaces(request.signal).then(setPlaces).catch(() => {
      if (!request.signal.aborted) setDataFailed(true);
    });
    return () => request.abort();
  }, []);

  const { dismissIntro, catalogOpen, searchOpen, closeSearch, closeCatalog, openSearch, closePlace,
    closeStory, selectScene, storyView, selectedPlace } = controller;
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
  const { timelineYear, setTimelineYear } = controller;
  const history = usePolities(timelineYear);
  const [focus, setFocus] = useState<AtlasSceneCamera>();
  const timeline = timelineYear !== undefined;
  const mapScene = useMemo<AtlasMapScene | null>(() => timeline ? {
    timeline: true,
    camera: { kind: "center", center: INITIAL_CENTER, zoom: INITIAL_ZOOM },
    hiddenLayers: STORY_HIDDEN_LAYERS,
    regions: history.rows.map(({ name, area, anchor }) => ({ name, polity: name, area, anchor, color: polityColor(name) })),
  } : scene?.map ?? null, [timeline, history.rows, scene]);
  const closeTimeline = useCallback(() => {
    setTimelineYear(undefined);
    storiesButton.current?.focus();
  }, [setTimelineYear]);
  const showStories = storiesEnabled && !controller.introVisible && (!mobile || (!selectedPlace && !searchOpen))
    && (catalogOpen || !!scene);
  const anchorPlace = !mobile && showStories && !!selectedPlace;
  const showReading = showStories || !!scripture;
  const readingDrawer = useRef<HTMLDivElement>(null);
  const placeOverlay = useRef<HTMLDivElement>(null);
  const placeShortcut = useRef<HTMLButtonElement | null>(null);
  const storiesButton = useRef<HTMLButtonElement>(null);
  const wasShowingStories = useRef(false);
  useEffect(() => {
    if (selectedPlace) return;
    placeShortcut.current?.focus({ preventScroll: true });
    placeShortcut.current = null;
  }, [selectedPlace]);
  useEffect(() => {
    if (wasShowingStories.current && !showStories && !mobile && !selectedPlace && !searchOpen && !controller.introVisible) {
      storiesButton.current?.focus({ preventScroll: true });
    }
    wasShowingStories.current = showStories;
  }, [showStories, mobile, selectedPlace, searchOpen, controller.introVisible]);
  const openDesktopSearch = useCallback(() => openSearch(showReading), [openSearch, showReading]);
  const search = {
    open: searchOpen, places, dataFailed, onSelect: (place: BiblicalPlace) => controller.selectPlace(place, !mobile),
    onStory: storiesEnabled ? selectScene : undefined, onOpen: openDesktopSearch, onClose: closeSearch,
  };
  // Keep Safari's search input focus inside the tap that opens the dialog.
  const openMobileSearch = () => flushSync(() => openSearch(false));
  const toggleStories = controller.toggleStories;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (studio || event.key !== "Escape" || event.defaultPrevented) return;
      if (menu) { setMenu(false); storiesButton.current?.focus(); return; }
      if (searchOpen) closeSearch();
      else if (scripture) closeScripture();
      else if (catalogOpen) closeStory();
      else if (selectedPlace) closePlace();
      else if (scene) closeStory();
      else if (timeline) closeTimeline();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [timeline, closeTimeline, studio, menu, searchOpen, closeSearch, scripture, closeScripture, catalogOpen, closePlace, closeStory, scene, selectedPlace]);

  const enterStudio = () => {
    setMenu(false);
    controller.explore();
    setStudio(true);
  };
  const openTimeline = () => { setMenu(false); setFocus(undefined); controller.openTimeline(); };
  const openMenu = studioEnabled ? () => {
    if (searchOpen) closeSearch();
    setMenu(!menu);
  } : storiesEnabled ? toggleStories : openTimeline;
  if (studio && places) return <Suspense fallback={<main className="atlas-shell">Opening Studio…</main>}>
    <Studio places={places} mobile={mobile} exit={() => setStudio(false)} />
  </Suspense>;

  return (
    <main className="atlas-shell" data-reading-open={!mobile && showReading ? "" : undefined}
      data-map-status={dataFailed ? "data-error" : status} onPointerDown={(event) => {
      if (!(event.target as Element).closest(".studio-menu,.atlas-stories-trigger,.atlas-mobile-nav")) setMenu(false);
      if ((event.target as Element).closest("[data-atlas-overlay]")) return;
      if (searchOpen) closeSearch();
      else if (catalogOpen) closeCatalog();
    }}>
      <AtlasMap terrain={preview?.mode === "terrain" ? preview.id : "B"} water={preview?.mode === "water" ? preview.id : "A"} places={places} layerVisibility={controller.layerVisibility} selectedPlace={selectedPlace}
        mobile={mobile} zoomCommand={controller.zoomCommand} readingDrawerRef={readingDrawer}
        placeOverlayRef={placeOverlay} anchorPlace={anchorPlace} focusSelectedPlace={controller.focusSelectedPlace}
        editorFocus={timeline ? focus : undefined} scene={mapScene} resetVersion={controller.resetVersion} onMapReady={onMapReady}
        onBaseStyleError={onBaseStyleError} onExplore={dismissIntro} onMapTap={controller.onMapTap} />
      <div className={`atlas-wash ${controller.introVisible ? "is-visible" : ""}`} aria-hidden="true" />
      {preview && !controller.introVisible && !searchOpen && !selectedPlace && !(mobile && showReading) &&
        <div className="terrain-preview" role="group" aria-label={"Compare " + preview.mode} data-atlas-overlay>
          {(["A", "B", "C"] as const).map((id) => (
            <button key={id} aria-pressed={preview.id === id} aria-label={id + " · " + names[id]}
              title={names[id]} onClick={() => {
                setPreview({ ...preview, id });
                const url = new URL(window.location.href);
                url.searchParams.set(preview.mode, id);
                window.history.replaceState(window.history.state, "", url);
              }}>{id}{preview.id === id && " · " + names[id]}</button>
          ))}
        </div>}
      <AtlasIntro visible={controller.introVisible} onExplore={dismissIntro} />
      <AtlasTopBar mobile={mobile} onReset={controller.reset} onZoom={controller.zoom} search={search}
        menuOpen={menu} onStories={!showReading ? openMenu : undefined} storiesButtonRef={storiesButton} />
      {mobile && !controller.introVisible && <AtlasMobileNav storiesEnabled={storiesEnabled}
        destination={searchOpen ? "search" : catalogOpen || scene || timeline ? "stories" : "explore"}
        explore={controller.explore} search={openMobileSearch} stories={showReading ? toggleStories : openMenu} />}
      {menu && <div className="studio-menu" data-atlas-overlay role="group" aria-label="Story options">
        <button onClick={() => { setMenu(false); toggleStories(); }}>Stories</button>
        <button onClick={openTimeline}>Historical timeline</button>
        <button disabled={!places} onClick={enterStudio}>Studio</button>
      </div>}
      {timelineYear !== undefined && !searchOpen && !menu && <HistoryTimeline year={timelineYear}
        change={setTimelineYear} data={history} close={closeTimeline}
        locate={row => setFocus(regionCamera(row.anchor, row.area))} />}
      {studioEnabled && !timeline && places && !controller.introVisible && !menu && !preview && !searchOpen && !selectedPlace && !showReading &&
        <StudioFeature open={enterStudio} />}
      {mobile && search.open && <MobileSearchSheet {...search} />}
      {(dataFailed || status !== "ready") && (
        <div className={`atlas-status ${dataFailed || status === "style-error" ? "is-error" : ""}`}
          role={dataFailed || status === "style-error" ? "alert" : "status"}>
          {dataFailed ? "Biblical atlas data could not load."
            : status === "style-error" ? "The map could not load. Place search is still available." : "Loading atlas…"}
        </div>
      )}
      {controller.introVisible && <p className="atlas-map-credits"><MapCredits /></p>}
      <div ref={placeOverlay} hidden={!!scripture} className={anchorPlace ? "atlas-story-place" : undefined}>
        <PlaceDrawer key={selectedPlace?.id} place={selectedPlace} detail={placeDetails.detail}
          detailStatus={placeDetails.status} mobile={mobile} focusOnOpen={!mobile && showStories}
          proposed={!!selectedPlace && mapScene?.proposedPlaceIds?.includes(selectedPlace.id)}
          onRead={readScripture} onClose={closePlace} /></div>
      {showReading && <div id="atlas-reading-drawer" ref={readingDrawer} className={mobile ? undefined : "atlas-reading-drawer"} data-atlas-overlay>
        {showStories && <div hidden={!!scripture}><TimelineDock catalogOpen={catalogOpen} view={storyView}
          places={mapScene?.placeIds?.flatMap((id) => places?.find((place) => place.id === id) ?? []) ?? []}
          onTimeline={openTimeline} onToggleCatalog={toggleStories} onCloseStory={closeStory}
          onSelect={selectScene} onPlaceSelect={(place, trigger) => {
            placeShortcut.current = trigger;
            controller.selectPlace(place);
          }} onRead={readScripture} /></div>}
        {scripture && <ScriptureReader key={scripture} value={scripture} mobile={mobile} fromPlace={!!selectedPlace} onClose={closeScripture} />}
      </div>}
    </main>
  );
}
