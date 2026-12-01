"use client";

import { useCallback, useState } from "react";
import { DEFAULT_LAYER_VISIBILITY } from "../lib/atlas/constants";
import type { AtlasStory, StoryScene } from "../lib/atlas/stories";
import type { AtlasLayerVisibility, BiblicalPlace } from "../lib/atlas/types";

export type AtlasOverlay = "menu" | "layers" | "stories" | "search";

export function useAtlasController() {
  const [selectedPlace, setSelectedPlace] = useState<BiblicalPlace | null>(null);
  const [introVisible, setIntroVisible] = useState(true);
  const [scripture, setScripture] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<AtlasOverlay | null>(null);
  const [storyView, setStoryView] = useState<{ story: AtlasStory; scene: StoryScene } | null>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<{ delta: 1 | -1 } | null>(null);
  const [layerVisibility, setLayerVisibility] = useState<AtlasLayerVisibility>(DEFAULT_LAYER_VISIBILITY);

  const dismissIntro = useCallback(() => setIntroVisible(false), []);
  const selectPlace = useCallback((place: BiblicalPlace) => {
    setScripture(null);
    setSelectedPlace(place);
    setIntroVisible(false);
    setOverlay(null);
    setStoryView((current) => current?.scene.map.placeIds?.includes(place.id) ? current : null);
  }, []);
  const closePlace = useCallback(() => setSelectedPlace(null), []);
  const closeOverlay = useCallback(() => setOverlay(null), []);
  const openScripture = useCallback((reference: string) => {
    setOverlay(null);
    setScripture(reference);
  }, []);
  const closeScripture = useCallback(() => setScripture(null), []);
  const openSearch = useCallback(() => {
    setScripture(null);
    setSelectedPlace(null);
    setIntroVisible(false);
    setOverlay("search");
  }, []);
  const toggleOverlay = (next: Exclude<AtlasOverlay, "search">) => {
    setScripture(null);
    setSelectedPlace(null);
    setIntroVisible(false);
    setOverlay((current) => current === next ? null : next);
  };
  const explore = () => {
    setScripture(null);
    setIntroVisible(false);
    setOverlay(null);
    setSelectedPlace(null);
    setStoryView(null);
  };
  const onMapTap = useCallback((place: BiblicalPlace | null) => {
    if (scripture) setScripture(null);
    else if (place) selectPlace(place);
    else setSelectedPlace(null);
  }, [scripture, selectPlace]);
  const reset = useCallback(() => {
    setScripture(null);
    setSelectedPlace(null);
    setIntroVisible(true);
    setOverlay(null);
    setStoryView(null);
    setResetVersion((version) => version + 1);
  }, []);
  const toggleLayer = useCallback((layer: keyof AtlasLayerVisibility) => {
    setLayerVisibility((current) => ({ ...current, [layer]: !current[layer] }));
  }, []);
  const selectScene = useCallback((story: AtlasStory, scene: StoryScene = story.scenes[0]) => {
    setScripture(null);
    setStoryView({ story, scene });
    setSelectedPlace(null);
    setOverlay(null);
    setIntroVisible(false);
  }, []);
  const closeStory = useCallback(() => setStoryView(null), []);

  return {
    selectedPlace, introVisible, overlay, storyView, selectScene, closeStory,
    scripture, openScripture, closeScripture,
    layerVisibility, resetVersion, dismissIntro, selectPlace, closePlace, closeOverlay,
    openSearch, toggleOverlay, explore, onMapTap, toggleLayer, reset,
    zoomCommand, zoom: (delta: 1 | -1) => setZoomCommand({ delta }),
  };
}
