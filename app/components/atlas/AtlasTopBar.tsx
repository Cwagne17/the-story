import type { ComponentProps } from "react";
import type { AtlasOverlay } from "../../hooks/useAtlasController";
import { PLACE_TIERS } from "../../lib/atlas/mapStyle";
import type { AtlasLayerVisibility } from "../../lib/atlas/types";
import { AtlasSearch } from "./AtlasSearch";
import { MapCredits } from "./MapCredits";

type AtlasTopBarProps = {
  mobile: boolean;
  onReset: () => void;
  search: ComponentProps<typeof AtlasSearch>;
  overlay: AtlasOverlay | null;
  onToggle: (overlay: "menu" | "layers") => void;
  onZoom: (delta: 1 | -1) => void;
  visibility: AtlasLayerVisibility;
  hiddenLayers?: readonly (keyof AtlasLayerVisibility)[];
  onLayerToggle: (layer: keyof AtlasLayerVisibility) => void;
  storyOpen: boolean;
  hasRegionShading: boolean;
};

export function AtlasTopBar({ mobile, onReset, search, overlay, onToggle, onZoom, visibility, hiddenLayers, onLayerToggle, storyOpen, hasRegionShading }: AtlasTopBarProps) {
  const menuOpen = overlay === "menu" || (!mobile && overlay === "layers");
  const layersOpen = mobile && overlay === "layers";

  return (
    <header className="atlas-topbar">
      <button type="button" className="atlas-wordmark" onClick={onReset} aria-label="The Story, reset atlas">
        The Story
      </button>
      {!mobile && <div className="atlas-desktop-search"><AtlasSearch {...search} /></div>}
      <div className="atlas-topbar__actions">
        {mobile && <div className="atlas-map-tools" role="group" aria-label="Map controls">
          <button type="button" className="atlas-topbar__button" aria-label="Zoom out" onClick={() => onZoom(-1)}>−</button>
          <button type="button" className="atlas-topbar__button" aria-label="Zoom in" onClick={() => onZoom(1)}>+</button>
          <button type="button" className="atlas-topbar__button" data-atlas-overlay aria-label="Map layers"
            aria-expanded={layersOpen} aria-controls={layersOpen ? "atlas-menu" : undefined} onClick={() => onToggle("layers")}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />
            </svg>
          </button>
        </div>}
        <button type="button" className="atlas-topbar__button atlas-topbar__more" data-atlas-overlay
          onClick={() => onToggle(menuOpen && overlay === "layers" ? "layers" : "menu")}
          aria-label={mobile ? "More options" : "Map options"} aria-expanded={menuOpen} aria-controls={menuOpen ? "atlas-menu" : undefined}>
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d={mobile ? "M5 12h1m5.5 0h1m5.5 0h1" : "M4 7h16M7 12h10m-7 5h4"} />
          </svg>
        </button>
        {(menuOpen || layersOpen) && (
          <section className="atlas-popover atlas-menu" data-atlas-overlay id="atlas-menu" aria-label={layersOpen ? "Map layers" : mobile ? "More options" : "Map options"}>
            {(!mobile || layersOpen) && <fieldset>
              <legend>Map layers</legend>
              {PLACE_TIERS.map(({ id, label }) => (
                <label key={id}>
                  <input type="checkbox" checked={visibility[id]} disabled={hiddenLayers?.includes(id)}
                    onChange={() => onLayerToggle(id)} />
                  <i aria-hidden="true" className={`legend-dot legend-dot--${id}`} />{label}
                </label>
              ))}
              <label><input type="checkbox" checked={visibility.labels} disabled={hiddenLayers?.includes("labels")}
                onChange={() => onLayerToggle("labels")} />Place labels</label>
              {hasRegionShading && (
                <label><input type="checkbox" checked={visibility.regions} disabled={hiddenLayers?.includes("regions")}
                  onChange={() => onLayerToggle("regions")} />Region shading</label>
              )}
              {storyOpen && <p>This story shows its featured places.</p>}
            </fieldset>}
            {menuOpen && <>
              <button type="button" onClick={onReset}>Reset map</button>
              <details>
                <summary>Map credits</summary>
                <p><MapCredits /></p>
                <p>Place data from <a href="https://www.openbible.info/geo/" target="_blank" rel="noreferrer">OpenBible.info</a> under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Many locations are approximate or disputed.</p>
              </details>
            </>}
          </section>
        )}
      </div>
    </header>
  );
}
