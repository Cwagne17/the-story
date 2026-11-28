"use client";

import { useEffect, useRef, useState } from "react";
import { scriptureName } from "../../lib/atlas/scripture";
import { STORIES, type AtlasStory } from "../../lib/atlas/stories";
import type { BiblicalPlace } from "../../lib/atlas/types";

type AtlasSearchProps = {
  open: boolean;
  sheet?: boolean;
  places: BiblicalPlace[] | null;
  dataFailed: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (place: BiblicalPlace) => void;
  onStory?: (story: AtlasStory) => void;
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\p{Diacritic}’']/gu, "").toLowerCase().trim();
}

function searchPlaces(places: BiblicalPlace[], query: string) {
  return places.map((place) => {
    const name = normalize(place.name);
    const source = normalize(place.sourceName);
    const modern = normalize(place.modernName ?? "");
    const types = normalize([place.primaryType, ...place.types].join(" "));
    const rank = name === query || source === query ? 0
      : name.startsWith(query) ? 1
      : modern === query ? 2
      : name.includes(query) || source.includes(query) || modern.includes(query) ? 3
      : types.includes(query) ? 4 : Infinity;
    return { place, rank };
  }).filter(({ rank }) => Number.isFinite(rank))
    .sort((a, b) => a.rank - b.rank || b.place.verseCount - a.place.verseCount || a.place.sourceName.localeCompare(b.place.sourceName))
    .slice(0, 8)
    .map(({ place }) => place);
}

export function AtlasSearch({ open, places, dataFailed, onOpen, onClose, onSelect, onStory, sheet = false }: AtlasSearchProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sheet) return;
    const focusSearch = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      input.current?.focus();
      onOpen();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, [onOpen, sheet]);

  const select = (action: () => void) => {
    setQuery("");
    setActive(0);
    input.current?.blur();
    action();
  };
  const normalized = normalize(query);
  const searchLabel = onStory ? "Search places and stories" : "Search places";
  const matches = normalized && places ? searchPlaces(places, normalized) : [];
  const storyResults = onStory ? STORIES.filter((story) => !normalized
    || normalize(story.title).includes(normalized)
    || (story.scenes.length === 1 && normalize(story.scenes[0].title).includes(normalized))).map((story) => ({
    id: story.id,
    title: story.title,
    subtitle: `Story · ${story.period}`,
    action: () => onStory(story),
  })) : [];
  const results = [
    ...storyResults,
    ...matches.map((place) => ({
      id: place.id,
      title: place.name,
      subtitle: [
        place.primaryType ?? "Biblical place",
        place.modernName && place.modernName !== place.name ? place.modernName : null,
        place.sourceName !== place.name && place.firstReference ? scriptureName(place.firstReference) : `${place.verseCount} ${place.verseCount === 1 ? "reference" : "references"}`,
      ].filter(Boolean).join(" · "),
      action: () => onSelect(place),
    })),
  ];
  const currentResult = results[active];

  return (
    <div className="atlas-search-wrap" data-atlas-overlay onBlur={(event) => {
      if (!sheet && !event.currentTarget.contains(event.relatedTarget)) onClose();
    }}>
      <label className={`atlas-search ${open ? "is-open" : ""}`}>
        <span className="atlas-search__icon" aria-hidden="true">⌕</span>
        <input ref={input} role="combobox" aria-label={searchLabel} aria-autocomplete="list"
          aria-expanded={open} aria-controls={open ? "atlas-search-results" : undefined}
          aria-activedescendant={open && currentResult ? `search-${currentResult.id}` : undefined}
          placeholder={`${searchLabel}…`} value={query}
          onFocus={sheet ? undefined : onOpen} onClick={sheet ? undefined : onOpen}
          onChange={(event) => { setQuery(event.target.value); setActive(0); if (!sheet) onOpen(); }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              event.stopPropagation();
              onClose();
            } else if (event.key === "Enter" && open && currentResult && !event.nativeEvent.isComposing) {
              event.preventDefault();
              select(currentResult.action);
            } else if (results.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              onOpen();
              const next = open ? (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length : 0;
              setActive(next);
              requestAnimationFrame(() => document.getElementById(`search-${results[next].id}`)?.scrollIntoView({ block: "nearest" }));
            }
          }} />
        {!sheet && <kbd aria-hidden="true">⌘ / Ctrl K</kbd>}
      </label>
      {open && <div className="atlas-popover atlas-search-panel">
        <ul id="atlas-search-results" role="listbox" aria-label="Search results">
          {results.map((result, index) => (
            <li id={`search-${result.id}`} key={result.id} role="option" aria-selected={active === index}
              onMouseEnter={() => setActive(index)} onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(result.action)}>
              <strong>{result.title}</strong><small>{result.subtitle}</small>
            </li>
          ))}
        </ul>
        {(!places || (normalized && !results.length)) && (
          <p role="status">{dataFailed ? "Place search is unavailable."
            : !places ? "Loading places…"
            : onStory ? "No places or stories match." : "No places match."}</p>
        )}
      </div>}
    </div>
  );
}
