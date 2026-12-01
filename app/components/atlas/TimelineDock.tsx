import { useEffect, useRef } from "react";
import { STORIES, type AtlasStory, type StoryScene } from "../../lib/atlas/stories";
import type { BiblicalPlace } from "../../lib/atlas/types";

type TimelineDockProps = {
  catalogOpen: boolean;
  view: { story: AtlasStory; scene: StoryScene } | null;
  places: BiblicalPlace[];
  onToggleCatalog: () => void;
  onCloseStory: () => void;
  onSelect: (story: AtlasStory, scene?: StoryScene) => void;
  onPlaceSelect: (place: BiblicalPlace) => void;
  onRead: (reference: string, trigger: HTMLButtonElement) => void;
};

export function TimelineDock({ catalogOpen, view, places, onToggleCatalog, onCloseStory, onSelect, onPlaceSelect, onRead }: TimelineDockProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const story = view?.story;
  useEffect(() => {
    if (catalogOpen || story) heading.current?.focus({ preventScroll: true });
  }, [catalogOpen, story]);

  if (catalogOpen) {
    return (
      <aside className="timeline-dock" data-atlas-overlay aria-labelledby="story-catalog-title">
        <button className="place-drawer__close" type="button" onClick={onToggleCatalog} aria-label="Close story list">×</button>
        <h2 ref={heading} tabIndex={-1} id="story-catalog-title">Stories &amp; timeline</h2>
        <ol className="story-list">
          {STORIES.map((story) => (
            <li key={story.id}>
              <button type="button" aria-current={view?.story.id === story.id ? "true" : undefined}
                onClick={() => onSelect(story)}>
                <span>{story.title}</span>
                <small>{story.period} · {story.scenes.length} {story.scenes.length === 1 ? "scene" : "stages"}</small>
              </button>
            </li>
          ))}
        </ol>
      </aside>
    );
  }

  if (!view) return null;
  const { story: currentStory, scene } = view;
  return (
    <aside className="timeline-dock" data-atlas-overlay aria-label={currentStory.title}>
      <div className="timeline-dock__top">
        <button type="button" className="timeline-dock__back" onClick={onToggleCatalog} aria-label="Back to all stories">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 12H5m6-6-6 6 6 6" />
          </svg>
        </button>
        <button className="place-drawer__close" type="button" onClick={onCloseStory} aria-label="Return to atlas">×</button>
      </div>
      {currentStory.scenes.length > 1 && (
        <nav aria-label={`${currentStory.title} timeline`}>
          <ol className="timeline-stages">
            {currentStory.scenes.map((item) => (
              <li key={item.id}>
                <button type="button" aria-current={scene.id === item.id ? "step" : undefined}
                  aria-label={item.title} onClick={() => onSelect(currentStory, item)}>
                  {item.label}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div aria-live="polite" aria-atomic="true">
        <p className="eyebrow timeline-dock__period">{currentStory.period}</p>
        <h2 ref={heading} tabIndex={-1}>{scene.title}</h2>
        <p>{scene.summary}</p>
      </div>
      <div className="timeline-dock__links">
        {[scene.passage, ...(scene.relatedPassages ?? [])].map((passage) => (
          <button type="button" key={passage} onClick={(event) => onRead(passage, event.currentTarget)}>{passage}</button>
        ))}
      </div>
      {places.length > 0 && (
        <div className="timeline-dock__places" aria-label="Featured places" role="group">
          {places.map((place) => <button type="button" key={place.id} onClick={() => onPlaceSelect(place)}>{scene.map.placeNames?.[place.id] ?? place.name}{scene.map.proposedPlaceIds?.includes(place.id) ? " (proposed)" : ""}</button>)}
        </div>
      )}
    </aside>
  );
}
