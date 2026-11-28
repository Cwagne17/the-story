import { useEffect, useRef } from "react";
import { esvLink } from "../../lib/atlas/scripture";
import { STORIES, type AtlasStory, type StoryScene } from "../../lib/atlas/stories";
import type { BiblicalPlace } from "../../lib/atlas/types";

type TimelineDockProps = {
  mobile: boolean;
  catalogOpen: boolean;
  view: { story: AtlasStory; scene: StoryScene } | null;
  places: BiblicalPlace[];
  onToggleCatalog: () => void;
  onCloseStory: () => void;
  onSelect: (story: AtlasStory, scene?: StoryScene) => void;
  onPlaceSelect: (place: BiblicalPlace) => void;
};

export function TimelineDock({ mobile, catalogOpen, view, places, onToggleCatalog, onCloseStory, onSelect, onPlaceSelect }: TimelineDockProps) {
  const entry = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const story = view?.story;
  const wasOpen = useRef(false);
  useEffect(() => {
    const hadPanel = wasOpen.current;
    wasOpen.current = catalogOpen || !!story;
    if (document.activeElement !== document.body) return;
    if (wasOpen.current) heading.current?.focus({ preventScroll: true });
    else if (hadPanel) entry.current?.focus({ preventScroll: true });
  }, [catalogOpen, story]);

  if (!catalogOpen && !view) {
    if (mobile) return null;
    return (
      <button ref={entry} type="button" className="timeline-entry" data-atlas-overlay onClick={onToggleCatalog} aria-expanded={false}>
        Stories &amp; timeline
      </button>
    );
  }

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
        <a href={esvLink(scene.passage)} target="_blank" rel="noreferrer">{scene.passage} (ESV)</a>
        {scene.relatedPassages?.map((passage) => (
          <a key={passage} href={esvLink(passage)} target="_blank" rel="noreferrer">{passage} (ESV)</a>
        ))}
      </div>
      {scene.routePlaceIds && <p className="timeline-route-note">Dashed lines connect selected stops. The paths are schematic.</p>}
      {places.length > 0 && (
        <div className="timeline-dock__places" aria-label="Featured places" role="group">
          {places.map((place) => <button type="button" key={place.id} onClick={() => onPlaceSelect(place)}>{scene.placeNames?.[place.id] ?? place.name}{scene.proposedPlaceIds?.includes(place.id) ? " (proposed)" : ""}</button>)}
        </div>
      )}
      {scene.regions && (
        <details className="timeline-regions">
          <summary>Regions in this scene</summary>
          <p>Labels and <a href="https://www.openbible.info/geo/" target="_blank" rel="noreferrer">OpenBible</a> shading show approximate geographic areas. The shaded shapes do not represent borders for a specific year.</p>
          <dl>
            {scene.regions.map((region) => (
              <div key={region.name}><dt>{region.name}</dt><dd>{region.description}</dd></div>
            ))}
          </dl>
          {currentStory.sources?.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}
        </details>
      )}
    </aside>
  );
}
