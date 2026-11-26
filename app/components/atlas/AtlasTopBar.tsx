import type { ComponentProps } from "react";
import { PLACE_TIERS } from "../../lib/atlas/mapStyle";
import type { AtlasLayerVisibility } from "../../lib/atlas/types";
import { AtlasSearch } from "./AtlasSearch";

type AtlasTopBarProps = {
  onReset: () => void;
  search: ComponentProps<typeof AtlasSearch>;
  panel: "layers" | "about" | null;
  onPanelToggle: (panel: "layers" | "about") => void;
  visibility: AtlasLayerVisibility;
  onLayerToggle: (layer: keyof AtlasLayerVisibility) => void;
  storyOpen: boolean;
};

export function AtlasTopBar({ onReset, search, panel, onPanelToggle, visibility, onLayerToggle, storyOpen }: AtlasTopBarProps) {
  return (
    <header className="atlas-topbar">
      <button type="button" className="atlas-wordmark" onClick={onReset} aria-label="The Story, reset atlas">
        The Story
      </button>
      <AtlasSearch {...search} />
      <div className="atlas-topbar__actions">
        <button type="button" className="atlas-topbar__button" onClick={search.onStory}>Nahum</button>
        <button type="button" className="atlas-topbar__button" onClick={() => onPanelToggle("layers")}
          aria-expanded={panel === "layers"} aria-controls={panel === "layers" ? "atlas-layers" : undefined}>
          Layers
        </button>
        <button type="button" className="atlas-topbar__button atlas-topbar__about" onClick={() => onPanelToggle("about")}
          aria-label="About The Story" aria-expanded={panel === "about"} aria-controls={panel === "about" ? "atlas-about" : undefined}>
          ?
        </button>
        {panel === "layers" && (
          <fieldset className="atlas-popover atlas-menu" id="atlas-layers" aria-label="Map layers">
            {PLACE_TIERS.map(({ id, label }) => (
              <label key={id}><input type="checkbox" checked={visibility[id]} disabled={storyOpen}
                onChange={() => onLayerToggle(id)} />{label}</label>
            ))}
            <label><input type="checkbox" checked={visibility.labels}
              onChange={() => onLayerToggle("labels")} />Place labels</label>
            {storyOpen && <p>This story shows its featured places.</p>}
          </fieldset>
        )}
        {panel === "about" && (
          <section className="atlas-popover atlas-menu" id="atlas-about" aria-label="About The Story">
            <p>Explore Scripture through the places and landscapes where its stories unfold.</p>
            <p>Place identifications and geographic shapes come from <a href="https://www.openbible.info/geo/" target="_blank" rel="noreferrer">OpenBible.info</a> under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Many locations are approximate or disputed.</p>
          </section>
        )}
      </div>
    </header>
  );
}
