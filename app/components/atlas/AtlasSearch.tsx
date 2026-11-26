"use client";

import { useEffect, useRef, useState } from "react";
import { scriptureName } from "../../lib/atlas/scripture";
import { NAHUM } from "../../lib/atlas/stories";
import type { BiblicalPlace } from "../../lib/atlas/types";

type AtlasSearchProps = {
  open: boolean;
  places: BiblicalPlace[] | null;
  dataFailed: boolean;
  onToggle: () => void;
  onSelect: (place: BiblicalPlace) => void;
  onStory: () => void;
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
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

export function AtlasSearch(props: AtlasSearchProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="atlas-search-wrap">
      <button ref={trigger} type="button" className={`atlas-search ${props.open ? "is-open" : ""}`}
        onClick={props.onToggle} aria-label="Search places and stories"
        aria-expanded={props.open} aria-controls={props.open ? "atlas-search-panel" : undefined}>
        <span className="atlas-search__icon" aria-hidden="true">⌕</span>
        <span className="atlas-search__placeholder">Search places and stories…</span>
        <kbd aria-hidden="true">⌘ / Ctrl K</kbd>
      </button>
      {props.open && (
        <SearchPanel {...props} onClose={() => {
          props.onToggle();
          trigger.current?.focus();
        }} />
      )}
    </div>
  );
}

function SearchPanel({ places, dataFailed, onSelect, onStory, onClose }: AtlasSearchProps & { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const normalized = normalize(query);
  const showStory = !normalized || normalize(`${NAHUM.title} ${NAHUM.scenes[0].title}`).includes(normalized);
  const matches = normalized && places ? searchPlaces(places, normalized) : [];
  const results = [
    ...(showStory ? [{ id: "nahum", title: NAHUM.title, subtitle: "Story · The fall of Nineveh", select: onStory }] : []),
    ...matches.map((place) => ({
      id: place.id,
      title: place.name,
      subtitle: [
        place.primaryType ?? "Biblical place",
        place.modernName && place.modernName !== place.name ? place.modernName : null,
        place.sourceName !== place.name && place.firstReference ? scriptureName(place.firstReference) : `${place.verseCount} ${place.verseCount === 1 ? "reference" : "references"}`,
      ].filter(Boolean).join(" · "),
      select: () => onSelect(place),
    })),
  ];

  return (
    <div className="atlas-popover atlas-search-panel" id="atlas-search-panel">
      <div className="atlas-search-panel__field">
        <input ref={input} role="combobox" aria-label="Search places and stories" aria-autocomplete="list"
          aria-expanded={results.length > 0} aria-controls="atlas-search-results"
          aria-activedescendant={results[active] ? `search-${results[active].id}` : undefined}
          placeholder="Try Jerusalem or Nahum" value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              onClose();
            } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              results[active]?.select();
            } else if (results.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              const next = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
              setActive(next);
              document.getElementById(`search-${results[next].id}`)?.scrollIntoView({ block: "nearest" });
            }
          }} />
        <button className="place-drawer__close" type="button" aria-label="Close search" onClick={onClose}>×</button>
      </div>
      <ul id="atlas-search-results" role="listbox" aria-label="Search results" hidden={!results.length}>
        {results.map((result, index) => (
          <li id={`search-${result.id}`} key={result.id} role="option" aria-selected={active === index}
            onMouseEnter={() => setActive(index)} onMouseDown={(event) => event.preventDefault()} onClick={result.select}>
            <strong>{result.title}</strong><small>{result.subtitle}</small>
          </li>
        ))}
      </ul>
      {(!places || (normalized && !results.length)) && (
        <p role="status">{dataFailed ? "Place search is unavailable." : places ? "No places or stories match." : "Loading places…"}</p>
      )}
    </div>
  );
}
