"use client";

import { useCallback, useState } from "react";
import { DEFAULT_LAYER_VISIBILITY } from "../lib/atlas/constants";
import type { AtlasStory, StoryScene } from "../lib/atlas/stories";
import type { BiblicalPlace } from "../lib/atlas/types";

export function useAtlasController() {
  const [selection, setSelection] = useState<{ place: BiblicalPlace; fromSearch: boolean } | null>(null);
  const [introVisible, setIntroVisible] = useState(true);
  const [scripture, setScripture] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [storyView, setStoryView] = useState<{ story: AtlasStory; scene: StoryScene } | null>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<{ delta: 1 | -1 } | null>(null);

  const dismissIntro = useCallback(() => setIntroVisible(false), []);
  const selectPlace = useCallback((place: BiblicalPlace, keepReading = false) => {
    setScripture(null);
    setSelection({ place, fromSearch: keepReading });
    setIntroVisible(false);
    setSearchOpen(false);
    if (!keepReading) {
      setCatalogOpen(false);
      setStoryView((current) => current?.scene.map.placeIds?.includes(place.id) ? current : null);
    }
  }, []);
  const closePlace = useCallback(() => setSelection(null), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeCatalog = useCallback(() => setCatalogOpen(false), []);
  const openScripture = useCallback((reference: string) => {
    setSearchOpen(false);
    setScripture(reference);
  }, []);
  const closeScripture = useCallback(() => setScripture(null), []);
  const openSearch = useCallback((keepReading: boolean) => {
    if (!keepReading) {
      setScripture(null);
      setSelection(null);
      setCatalogOpen(false);
    }
    setIntroVisible(false);
    setSearchOpen(true);
  }, []);
  const toggleStories = useCallback(() => {
    setScripture(null);
    setSelection(null);
    setIntroVisible(false);
    setSearchOpen(false);
    setCatalogOpen((current) => !current);
  }, []);
  const explore = () => {
    setScripture(null);
    setIntroVisible(false);
    setCatalogOpen(false);
    setSearchOpen(false);
    setSelection(null);
    setStoryView(null);
  };
  const onMapTap = useCallback((place: BiblicalPlace | null) => {
    if (scripture) setScripture(null);
    else if (place) selectPlace(place);
    else setSelection(null);
  }, [scripture, selectPlace]);
  const reset = useCallback(() => {
    setScripture(null);
    setSelection(null);
    setIntroVisible(true);
    setCatalogOpen(false);
    setSearchOpen(false);
    setStoryView(null);
    setResetVersion((version) => version + 1);
  }, []);
  const selectScene = useCallback((story: AtlasStory, scene: StoryScene = story.scenes[0]) => {
    setScripture(null);
    setStoryView({ story, scene });
    setSelection(null);
    setCatalogOpen(false);
    setSearchOpen(false);
    setIntroVisible(false);
  }, []);
  const closeStory = useCallback(() => {
    setStoryView(null);
    setSelection(null);
    setCatalogOpen(false);
  }, []);

  return {
    selectedPlace: selection?.place ?? null, focusSelectedPlace: selection?.fromSearch ?? false,
    introVisible, catalogOpen, searchOpen, storyView, selectScene, closeStory,
    scripture, openScripture, closeScripture,
    layerVisibility: DEFAULT_LAYER_VISIBILITY, resetVersion, dismissIntro, selectPlace, closePlace, closeSearch, closeCatalog,
    openSearch, toggleStories, explore, onMapTap, reset,
    zoomCommand, zoom: (delta: 1 | -1) => setZoomCommand({ delta }),
  };
}
