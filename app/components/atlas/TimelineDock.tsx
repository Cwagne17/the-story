import { esvLink } from "../../lib/atlas/scripture";
import { NAHUM, type StoryScene } from "../../lib/atlas/stories";

import type { BiblicalPlace } from "../../lib/atlas/types";

export function TimelineDock({ scene, places, onSelect, onPlaceSelect }: {
  scene: StoryScene;
  places: BiblicalPlace[];
  onSelect: (scene: StoryScene | null) => void;
  onPlaceSelect: (place: BiblicalPlace) => void;
}) {
  return (
    <aside className="timeline-dock" aria-label={NAHUM.title}>
      <button className="place-drawer__close" type="button" onClick={() => onSelect(null)} aria-label="Return to atlas">×</button>
      <p className="eyebrow">{scene.period}</p>
      <h2>{scene.title}</h2>
      <p>{scene.summary}</p>
      <div className="timeline-dock__links">
        <a href={esvLink(scene.passage)} target="_blank" rel="noreferrer">{scene.passage} (ESV)</a>
        <a href={NAHUM.source} target="_blank" rel="noreferrer">Historical source</a>
      </div>
      {places.length > 0 && (
        <div className="timeline-dock__places" aria-label="Featured places" role="group">
          {places.map((place) => <button type="button" key={place.id} onClick={() => onPlaceSelect(place)}>{place.name}</button>)}
        </div>
      )}
      {NAHUM.scenes.length > 1 && (
        <nav aria-label="Story scenes">
          {NAHUM.scenes.map((item) => (
            <button key={item.id} type="button" aria-current={scene.id === item.id ? "step" : undefined} onClick={() => onSelect(item)}>{item.title}</button>
          ))}
        </nav>
      )}
    </aside>
  );
}
