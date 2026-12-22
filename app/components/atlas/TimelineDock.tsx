import type { CloudStory } from "../../lib/library/contract";
import { MyStories } from "./MyStories";
import { useEffect, useRef, useState } from "react";
import { STORIES, type AtlasStory, type StoryScene } from "../../lib/atlas/stories";
import type { BiblicalPlace } from "../../lib/atlas/types";

type TimelineDockProps = {
  library?: { mine: boolean; setMine: (value: boolean) => void; signedIn: boolean; open: (story: CloudStory) => void };
  catalogOpen: boolean;
  view: { story: AtlasStory; scene: StoryScene } | null;
  places: BiblicalPlace[];
  onToggleCatalog: () => void;
  onCloseStory: () => void;
  onSelect: (story: AtlasStory, scene?: StoryScene) => void;
  onPlaceSelect: (place: BiblicalPlace, trigger: HTMLButtonElement) => void;
  onRead: (reference: string, trigger: HTMLButtonElement) => void;
};

export function TimelineDock({ library, catalogOpen, view, places, onToggleCatalog, onCloseStory, onSelect, onPlaceSelect, onRead }: TimelineDockProps) {
  const [query, setQuery] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const sceneList = useRef<HTMLOListElement>(null);
  const story = view?.story;
  const activeSceneId = view?.scene.id;
  useEffect(() => {
    if (catalogOpen || story) heading.current?.focus({ preventScroll: true });
  }, [catalogOpen, story]);
  useEffect(() => {
    const list = sceneList.current;
    list?.closest(".timeline-dock")?.scrollTo({ top: 0 });
    const active = list?.querySelector<HTMLButtonElement>('[aria-current="step"]');
    if (!list || !active) return;
    const viewport = list.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    if (tab.left < viewport.left) list.scrollLeft += tab.left - viewport.left;
    else if (tab.right > viewport.right) list.scrollLeft += tab.right - viewport.right;
  }, [activeSceneId, catalogOpen, story]);

  if (catalogOpen) {
    const featured = STORIES.filter(story => story.title.toLowerCase().includes(query.trim().toLowerCase()));
    return (
      <aside className="timeline-dock" data-atlas-overlay aria-labelledby="story-catalog-title">
        <button className="place-drawer__close" type="button" onClick={onCloseStory} aria-label="Close story list">×</button>
        <h2 ref={heading} tabIndex={-1} id="story-catalog-title">{library ? "Library" : "Stories & timeline"}</h2>
        {library && <div className="library-tabs" role="group" aria-label="Story collection">
          <button aria-pressed={!library.mine} onClick={() => { setQuery(""); library.setMine(false); }}>Featured</button>
          <button aria-pressed={library.mine} onClick={() => { setQuery(""); library.setMine(true); }}>My Stories</button>
        </div>}
        {library && (!library.mine || library.signedIn) && <input type="search" className="library-filter" aria-label="Filter stories" placeholder="Filter stories…"
          value={query} onChange={e => setQuery(e.target.value)} />}
        {library?.mine ? <MyStories query={query} key={String(library.signedIn)} signedIn={library.signedIn} open={library.open} /> : (
        <ol className="story-list">
          {!featured.length && <li>No matching stories.</li>}
          {featured.map((story) => (
            <li key={story.id}>
              <button type="button" aria-current={view?.story.id === story.id ? "true" : undefined}
                onClick={() => onSelect(story)}>
                <span>{story.title}</span>
                <small>{story.period} · {story.scenes.length} {story.scenes.length === 1 ? "scene" : "scenes"}</small>
              </button>
            </li>
          ))}
        </ol>)}
      </aside>
    );
  }

  if (!view) return null;
  const { story: currentStory, scene } = view;
  const scenes = currentStory.scenes;
  const sceneIndex = scenes.indexOf(scene);
  return (
    <aside className="timeline-dock" data-atlas-overlay aria-label={currentStory.title}>
      <div className="timeline-dock__top">
        <button type="button" className="reading-back" onClick={onToggleCatalog}>
          <span aria-hidden="true">← </span>All stories
        </button>
        <button className="place-drawer__close" type="button" onClick={onCloseStory} aria-label="Return to atlas">×</button>
      </div>
      {scenes.length > 1 && (
        <nav className="story-scene-nav" aria-label={`${currentStory.title} scenes`}>
          <ol ref={sceneList} className="story-scene-tabs" data-scrollable={scenes.length > 4 || undefined}>
            {scenes.map((item) => (
              <li key={item.id}>
                <button type="button" aria-current={scene.id === item.id ? "step" : undefined}
                  aria-label={item.title} onClick={() => onSelect(currentStory, item)}>
                  {item.label}
                </button>
              </li>
            ))}
          </ol>
          {scenes.length > 4 && <div className="story-scene-pagination">
            <button type="button" aria-label="Previous scene" disabled={sceneIndex <= 0}
              onClick={() => onSelect(currentStory, scenes[sceneIndex - 1])}>←</button>
            <span>Scene {sceneIndex + 1} of {scenes.length}</span>
            <button type="button" aria-label="Next scene" disabled={sceneIndex >= scenes.length - 1}
              onClick={() => onSelect(currentStory, scenes[sceneIndex + 1])}>→</button>
          </div>}
        </nav>
      )}
      <div aria-live="polite" aria-atomic="true">
        <p className="eyebrow">{currentStory.title === scene.title ? currentStory.period : currentStory.title}</p>
        <h2 ref={heading} tabIndex={-1}>{scene.title}</h2>
        <p>{scene.summary}</p>
      </div>
      <div className="timeline-dock__links">
        {[scene.passage, ...(scene.relatedPassages ?? [])].map((passage) => (
          <button type="button" key={passage} onClick={(event) => onRead(passage, event.currentTarget)}>{passage}</button>
        ))}
      </div>
      {places.length > 0 && (
        <div className="scene-place-shortcuts" aria-label="Featured places" role="group">
          {places.map((place) => <button type="button" key={place.id} onClick={(event) => onPlaceSelect(place, event.currentTarget)}>
            {scene.map.placeNames?.[place.id] ?? place.name}{scene.map.proposedPlaceIds?.includes(place.id) ? " (proposed)" : ""}
          </button>)}
        </div>
      )}
      <div className="story-sources">
        <p>{scene.mapNote}</p>
        {scene.map.routes?.length ? <p>Dashed lines join selected locations schematically. They do not trace the exact roads or sailing tracks.</p> : null}
        {scene.map.regions?.some(({ shapePlaceId }) => shapePlaceId) && <p>Shaded areas show approximate regions without dated borders.</p>}
        <ul>
          {scene.sources.map(({ title, url }) => <li key={url}>
            <a href={url} target="_blank" rel="noreferrer">{title}</a>
          </li>)}
        </ul>
      </div>
    </aside>
  );
}
