"use client";

import { useCallback, useState } from "react";
import { DEFAULT_LAYER_VISIBILITY } from "../lib/atlas/constants";
import { NAHUM, type StoryScene } from "../lib/atlas/stories";
import type { AtlasLayerVisibility, BiblicalPlace } from "../lib/atlas/types";

export function useAtlasController() {
  const [selectedPlace, setSelectedPlace] = useState<BiblicalPlace | null>(null);
  const [introVisible, setIntroVisible] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [panel, setPanel] = useState<"layers" | "about" | null>(null);
  const [scene, setScene] = useState<StoryScene | null>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const [layerVisibility, setLayerVisibility] = useState<AtlasLayerVisibility>(DEFAULT_LAYER_VISIBILITY);
  const dismissIntro = useCallback(() => setIntroVisible(false), []);
  const selectPlace = useCallback((place: BiblicalPlace) => { setSelectedPlace(place); setIntroVisible(false); setSearchOpen(false); setPanel(null); setScene((current) => current?.placeIds.includes(place.id) ? current : null); }, []);
  const closePlace = useCallback(() => setSelectedPlace(null), []);
  const reset = useCallback(() => { setSelectedPlace(null); setIntroVisible(true); setSearchOpen(false); setPanel(null); setScene(null); setResetVersion((version) => version + 1); }, []);
  const toggleLayer = useCallback((layer: keyof AtlasLayerVisibility) => setLayerVisibility((current) => ({ ...current, [layer]: !current[layer] })), []);
  const selectScene = useCallback((nextScene: StoryScene | null) => {
    setScene(nextScene);
    setSelectedPlace(null);
    setSearchOpen(false);
    setPanel(null);
    setIntroVisible(false);
  }, []);
  const openStory = useCallback(() => selectScene(NAHUM.scenes[0]), [selectScene]);
  return { selectedPlace, introVisible, searchOpen, panel, scene, selectScene, openStory, layerVisibility, resetVersion, dismissIntro, selectPlace, closePlace, setSearchOpen, setPanel, toggleLayer, reset };
}
