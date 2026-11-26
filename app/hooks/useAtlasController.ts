"use client";

import { useCallback, useState } from "react";
import { DEFAULT_LAYER_VISIBILITY } from "../lib/atlas/constants";
import type { AtlasStory, StoryScene } from "../lib/atlas/stories";
import type { AtlasLayerVisibility, BiblicalPlace } from "../lib/atlas/types";

export type AtlasPanel = "menu" | "stories";

export function useAtlasController() {
  const [selectedPlace, setSelectedPlace] = useState<BiblicalPlace | null>(null);
  const [introVisible, setIntroVisible] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [panel, setPanel] = useState<AtlasPanel | null>(null);
  const [storyView, setStoryView] = useState<{ story: AtlasStory; scene: StoryScene } | null>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const [layerVisibility, setLayerVisibility] = useState<AtlasLayerVisibility>(DEFAULT_LAYER_VISIBILITY);

  const dismissIntro = useCallback(() => setIntroVisible(false), []);
  const selectPlace = useCallback((place: BiblicalPlace) => {
    setSelectedPlace(place);
    setIntroVisible(false);
    setSearchOpen(false);
    setPanel(null);
    setStoryView((current) => current?.scene.placeIds.includes(place.id) ? current : null);
  }, []);
  const closePlace = useCallback(() => setSelectedPlace(null), []);
  const reset = useCallback(() => {
    setSelectedPlace(null);
    setIntroVisible(true);
    setSearchOpen(false);
    setPanel(null);
    setStoryView(null);
    setResetVersion((version) => version + 1);
  }, []);
  const toggleLayer = useCallback((layer: keyof AtlasLayerVisibility) => {
    setLayerVisibility((current) => ({ ...current, [layer]: !current[layer] }));
  }, []);
  const selectScene = useCallback((story: AtlasStory, scene: StoryScene = story.scenes[0]) => {
    setStoryView({ story, scene });
    setSelectedPlace(null);
    setSearchOpen(false);
    setPanel(null);
    setIntroVisible(false);
  }, []);
  const closeStory = useCallback(() => setStoryView(null), []);

  return {
    selectedPlace, introVisible, searchOpen, panel, storyView, selectScene, closeStory,
    layerVisibility, resetVersion, dismissIntro, selectPlace, closePlace, setSearchOpen,
    setPanel, toggleLayer, reset,
  };
}
