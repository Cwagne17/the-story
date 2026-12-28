import { Button, CloseButton } from "../ui/Button";
import { useEffect, useRef } from "react";
import { STORIES, type AtlasStory, type StoryScene } from "../../lib/atlas/stories";
import type { BiblicalPlace } from "../../lib/atlas/types";

type TimelineDockProps = {
  catalogOpen: boolean;
  view: { story: AtlasStory; scene: StoryScene } | null;
  places: BiblicalPlace[];
  onTimeline: () => void;
  onToggleCatalog: () => void;
  onCloseStory: () => void;
  onSelect: (story: AtlasStory, scene?: StoryScene) => void;
  onPlaceSelect: (place: BiblicalPlace, trigger: HTMLButtonElement) => void;
  onRead: (reference: string, trigger: HTMLButtonElement) => void;
};

export function TimelineDock({ catalogOpen, view, places, onTimeline, onToggleCatalog, onCloseStory, onSelect, onPlaceSelect, onRead }: TimelineDockProps) {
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
    return (
      <aside className="timeline-dock" data-atlas-overlay aria-labelledby="story-catalog-title">
        <CloseButton onClick={onCloseStory} label="Close story list" />
        <h2 ref={heading} tabIndex={-1} id="story-catalog-title">Stories &amp; timeline</h2>
        <Button variant="back" onClick={onTimeline}>Timeline →</Button>
        <ol className="story-list">
          {STORIES.map((story) => (
            <li key={story.id}>
              <Button aria-current={view?.story.id === story.id ? "true" : undefined}
                onClick={() => onSelect(story)}>
                <span>{story.title}</span>
                <small>{story.period} · {story.scenes.length} {story.scenes.length === 1 ? "scene" : "scenes"}</small>
              </Button>
            </li>
          ))}
        </ol>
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
        <Button variant="back" onClick={onToggleCatalog}>
          <span aria-hidden="true">← </span>All stories
        </Button>
        <CloseButton onClick={onCloseStory} label="Return to atlas" />
      </div>
      {scenes.length > 1 && (
        <nav className="story-scene-nav" aria-label={`${currentStory.title} scenes`}>
          <ol ref={sceneList} className="story-scene-tabs" data-scrollable={scenes.length > 4 || undefined}>
            {scenes.map((item) => (
              <li key={item.id}>
                <Button aria-current={scene.id === item.id ? "step" : undefined}
                  aria-label={item.title} onClick={() => onSelect(currentStory, item)}>
                  {item.label}
                </Button>
              </li>
            ))}
          </ol>
          {scenes.length > 4 && <div className="story-scene-pagination">
            <Button aria-label="Previous scene" disabled={sceneIndex <= 0}
              onClick={() => onSelect(currentStory, scenes[sceneIndex - 1])}>←</Button>
            <span>Scene {sceneIndex + 1} of {scenes.length}</span>
            <Button aria-label="Next scene" disabled={sceneIndex >= scenes.length - 1}
              onClick={() => onSelect(currentStory, scenes[sceneIndex + 1])}>→</Button>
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
          <Button key={passage} onClick={(event) => onRead(passage, event.currentTarget)}>{passage}</Button>
        ))}
      </div>
      {places.length > 0 && (
        <div className="scene-place-shortcuts" aria-label="Featured places" role="group">
          {places.map((place) => <Button key={place.id} onClick={(event) => onPlaceSelect(place, event.currentTarget)}>
            {scene.map.placeNames?.[place.id] ?? place.name}{scene.map.proposedPlaceIds?.includes(place.id) ? " (proposed)" : ""}
          </Button>)}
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
