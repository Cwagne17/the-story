"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAtlasMobile } from "../../hooks/useAtlasMobile";
import { useAtlasController } from "../../hooks/useAtlasController";
import { usePlaceDetails } from "../../hooks/usePlaceDetails";
import { terrainNames, type Terrain } from "../../lib/atlas/mapStyle";
import { waterNames } from "../../lib/atlas/water";
import { loadPlaces } from "../../lib/atlas/data";
import type { BiblicalPlace } from "../../lib/atlas/types";
import { configured, signIn, signOut, startSession } from "../../lib/library/client";
import type { CloudStory } from "../../lib/library/contract";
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
  const { dismissIntro, toggleStories } = controller;
  const [cloud, setCloud] = useState<CloudStory>();
  const [signedIn, setSignedIn] = useState(false);
  const [accountError, setAccountError] = useState(false);
  const [mine, setMine] = useState(false);
  useEffect(() => {
    if (!studioEnabled || !configured) return;
    let active = true;
    const returning = new URLSearchParams(location.search).has("state");
    void startSession().then(value => {
      if (!active) return;
      setSignedIn(value);
      if (returning && value) {
        setMine(true);
        toggleStories();
      }
    }).catch(() => { if (active) setAccountError(true); });
    return () => { active = false; };
  }, [toggleStories]);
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

  const { catalogOpen, searchOpen, closeSearch, closeCatalog, openSearch, closePlace,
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
  const mapScene = scene?.map ?? null;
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


  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (studio || event.key !== "Escape" || event.defaultPrevented) return;
      if (menu) { setMenu(false); storiesButton.current?.focus(); return; }
      if (searchOpen) closeSearch();
      else if (scripture) closeScripture();
      else if (catalogOpen) closeStory();
      else if (selectedPlace) closePlace();
      else if (scene) closeStory();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [studio, menu, searchOpen, closeSearch, scripture, closeScripture, catalogOpen, closePlace, closeStory, scene, selectedPlace]);

  const enterStudio = () => {
    setMenu(false);
    controller.explore();
    setStudio(true);
  };
  function library(personal: boolean) {
    setMenu(false);
    setMine(personal);
    toggleStories();
  }
  function account() {
    if (!configured) return library(true);
    setAccountError(false);
    void (signedIn ? signOut() : signIn()).catch(() => setAccountError(true));
  }
  const openMenu = studioEnabled ? () => {
    if (searchOpen) closeSearch();
    setMenu(!menu);
  } : toggleStories;
  if (studio && places) return <Suspense fallback={<main className="atlas-shell">Opening Studio…</main>}>
    <Studio places={places} mobile={mobile} signedIn={signedIn} cloud={cloud} exit={() => { setCloud(undefined); setStudio(false); }} />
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
        scene={mapScene} resetVersion={controller.resetVersion} onMapReady={onMapReady}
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
        menuOpen={menu} onStories={storiesEnabled && !showReading ? openMenu : undefined} storiesButtonRef={storiesButton} />
      {mobile && !controller.introVisible && <AtlasMobileNav storiesEnabled={storiesEnabled}
        destination={searchOpen ? "search" : catalogOpen || scene ? "stories" : "explore"}
        explore={controller.explore} search={openMobileSearch} stories={showReading ? toggleStories : openMenu} />}
      {menu && <div className="studio-menu" data-atlas-overlay role="group" aria-label="Story options">
        <button onClick={() => library(false)}>Library</button>
        <button disabled={!places} onClick={enterStudio}>Studio</button>
        <button className="account-action" onClick={account}>{signedIn ? "Sign out" : "Sign in"}</button>
      </div>}
      {studioEnabled && places && !controller.introVisible && !menu && !preview && !searchOpen && !selectedPlace && !showReading &&
        <StudioFeature open={enterStudio} />}
      {accountError && <div role="alert" className="atlas-status">Sign-in failed. Please try again. <button onClick={() => setAccountError(false)}>Dismiss</button></div>}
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
        {showStories && <div hidden={!!scripture}><TimelineDock
          library={studioEnabled ? { signedIn, mine, setMine, open: story => { setCloud(story); enterStudio(); } } : undefined}
          catalogOpen={catalogOpen} view={storyView}
          places={mapScene?.placeIds?.flatMap((id) => places?.find((place) => place.id === id) ?? []) ?? []}
          onToggleCatalog={toggleStories} onCloseStory={closeStory}
          onSelect={selectScene} onPlaceSelect={(place, trigger) => {
            placeShortcut.current = trigger;
            controller.selectPlace(place);
          }} onRead={readScripture} /></div>}
        {scripture && <ScriptureReader key={scripture} value={scripture} mobile={mobile} fromPlace={!!selectedPlace} onClose={closeScripture} />}
      </div>}
    </main>
  );
}
