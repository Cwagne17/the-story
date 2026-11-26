import type { ComponentProps } from "react";
import { PLACE_TIERS } from "../../lib/atlas/mapStyle";
import type { AtlasLayerVisibility } from "../../lib/atlas/types";
import { AtlasSearch } from "./AtlasSearch";
import { MapCredits } from "./MapCredits";

type AtlasTopBarProps = {
  onReset: () => void;
  search: ComponentProps<typeof AtlasSearch>;
  menuOpen: boolean;
  onMenuToggle: () => void;
  visibility: AtlasLayerVisibility;
  onLayerToggle: (layer: keyof AtlasLayerVisibility) => void;
  storyOpen: boolean;
  hasRegionShading: boolean;
};

export function AtlasTopBar({ onReset, search, menuOpen, onMenuToggle, visibility, onLayerToggle, storyOpen, hasRegionShading }: AtlasTopBarProps) {
  return (
    <header className="atlas-topbar">
      <button type="button" className="atlas-wordmark" onClick={onReset} aria-label="The Story, reset atlas">
        The Story
      </button>
      <AtlasSearch {...search} />
      <div className="atlas-topbar__actions">
        <button type="button" className="atlas-topbar__button atlas-topbar__more" onClick={onMenuToggle}
          aria-label="Map options" aria-expanded={menuOpen} aria-controls={menuOpen ? "atlas-menu" : undefined}>
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M4 7h16M7 12h10m-7 5h4" />
          </svg>
        </button>
        {menuOpen && (
          <section className="atlas-popover atlas-menu" id="atlas-menu" aria-label="Map options">
            <fieldset>
              <legend>Map layers</legend>
              {PLACE_TIERS.map(({ id, label }) => (
                <label key={id}>
                  <input type="checkbox" checked={visibility[id]} disabled={storyOpen}
                    onChange={() => onLayerToggle(id)} />
                  <i aria-hidden="true" className={`legend-dot legend-dot--${id}`} />{label}
                </label>
              ))}
              <label><input type="checkbox" checked={visibility.labels}
                onChange={() => onLayerToggle("labels")} />Place labels</label>
              {hasRegionShading && (
                <label><input type="checkbox" checked={visibility.regions}
                  onChange={() => onLayerToggle("regions")} />Region shading</label>
              )}
              {storyOpen && <p>This story shows its featured places.</p>}
            </fieldset>
            <button type="button" onClick={onReset}>Reset map</button>
            <details>
              <summary>Map credits</summary>
              <p><MapCredits /></p>
              <p>Place data from <a href="https://www.openbible.info/geo/" target="_blank" rel="noreferrer">OpenBible.info</a> under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Many locations are approximate or disputed.</p>
            </details>
          </section>
        )}
      </div>
    </header>
  );
}
