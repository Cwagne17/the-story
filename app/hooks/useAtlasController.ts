"use client";

import { useCallback, useState } from "react";
import { DEFAULT_LAYER_VISIBILITY } from "../lib/atlas/constants";
import type { AtlasStory, StoryScene } from "../lib/atlas/stories";
import type { AtlasLayerVisibility, BiblicalPlace } from "../lib/atlas/types";

export type AtlasOverlay = "menu" | "layers" | "stories" | "search";

export function useAtlasController() {
  const [selectedPlace, setSelectedPlace] = useState<BiblicalPlace | null>(null);
  const [introVisible, setIntroVisible] = useState(true);
  const [overlay, setOverlay] = useState<AtlasOverlay | null>(null);
  const [storyView, setStoryView] = useState<{ story: AtlasStory; scene: StoryScene } | null>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<{ delta: 1 | -1 } | null>(null);
  const [layerVisibility, setLayerVisibility] = useState<AtlasLayerVisibility>(DEFAULT_LAYER_VISIBILITY);

  const dismissIntro = useCallback(() => setIntroVisible(false), []);
  const selectPlace = useCallback((place: BiblicalPlace) => {
    setSelectedPlace(place);
    setIntroVisible(false);
    setOverlay(null);
    setStoryView((current) => current?.scene.placeIds.includes(place.id) ? current : null);
  }, []);
  const closePlace = useCallback(() => setSelectedPlace(null), []);
  const closeOverlay = useCallback(() => setOverlay(null), []);
  const openSearch = useCallback(() => {
    setSelectedPlace(null);
    setIntroVisible(false);
    setOverlay("search");
  }, []);
  const toggleOverlay = (next: Exclude<AtlasOverlay, "search">) => {
    setSelectedPlace(null);
    setIntroVisible(false);
    setOverlay((current) => current === next ? null : next);
  };
  const explore = () => {
    setIntroVisible(false);
    setOverlay(null);
    setSelectedPlace(null);
    setStoryView(null);
  };
  const onMapTap = useCallback((place: BiblicalPlace | null) => {
    if (place) selectPlace(place);
    else setSelectedPlace(null);
  }, [selectPlace]);
  const reset = useCallback(() => {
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
    setStoryView({ story, scene });
    setSelectedPlace(null);
    setOverlay(null);
    setIntroVisible(false);
  }, []);
  const closeStory = useCallback(() => setStoryView(null), []);

  return {
    selectedPlace, introVisible, overlay, storyView, selectScene, closeStory,
    layerVisibility, resetVersion, dismissIntro, selectPlace, closePlace, closeOverlay,
    openSearch, toggleOverlay, explore, onMapTap, toggleLayer, reset,
    zoomCommand, zoom: (delta: 1 | -1) => setZoomCommand({ delta }),
  };
}
