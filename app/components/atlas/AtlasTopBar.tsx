import type { ComponentProps, RefObject } from "react";
import { AtlasSearch } from "./AtlasSearch";

type AtlasTopBarProps = {
  mobile: boolean;
  onReset: () => void;
  search?: ComponentProps<typeof AtlasSearch>;
  onZoom: (delta: 1 | -1) => void;
  menuOpen: boolean;
  onStories?: () => void;
  storiesButtonRef: RefObject<HTMLButtonElement | null>;
};

export function AtlasTopBar({ menuOpen, mobile, onReset, search, onZoom, onStories, storiesButtonRef }: AtlasTopBarProps) {
  return (
    <header className="atlas-topbar">
      <button type="button" className="atlas-wordmark" onClick={onReset} aria-label="The Story, reset atlas">
        The Story
      </button>
      {!mobile && <div className="atlas-desktop-search">{search && <AtlasSearch {...search} />}</div>}
      <div className="atlas-topbar__actions">
        {mobile ? <div className="atlas-map-tools" role="group" aria-label="Map controls">
          <button type="button" className="atlas-topbar__button" aria-label="Zoom out" onClick={() => onZoom(-1)}>−</button>
          <button type="button" className="atlas-topbar__button" aria-label="Zoom in" onClick={() => onZoom(1)}>+</button>
        </div> : onStories && (
          <button ref={storiesButtonRef} type="button" className="atlas-topbar__button atlas-stories-trigger"
            data-atlas-overlay aria-label="Stories & timeline" title="Stories & timeline"
            aria-expanded={menuOpen}
            onClick={onStories}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
