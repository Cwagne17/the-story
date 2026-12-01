import type { ComponentProps, RefObject } from "react";
import { AtlasSearch } from "./AtlasSearch";

type AtlasTopBarProps = {
  mobile: boolean;
  onReset: () => void;
  search: ComponentProps<typeof AtlasSearch>;
  onZoom: (delta: 1 | -1) => void;
  onStories?: () => void;
  storiesOpen: boolean;
  storiesButtonRef: RefObject<HTMLButtonElement | null>;
};

export function AtlasTopBar({ mobile, onReset, search, onZoom, onStories, storiesOpen, storiesButtonRef }: AtlasTopBarProps) {
  return (
    <header className="atlas-topbar">
      <button type="button" className="atlas-wordmark" onClick={onReset} aria-label="The Story, reset atlas">
        The Story
      </button>
      {!mobile && <div className="atlas-desktop-search"><AtlasSearch {...search} /></div>}
      <div className="atlas-topbar__actions">
        {mobile ? <div className="atlas-map-tools" role="group" aria-label="Map controls">
          <button type="button" className="atlas-topbar__button" aria-label="Zoom out" onClick={() => onZoom(-1)}>−</button>
          <button type="button" className="atlas-topbar__button" aria-label="Zoom in" onClick={() => onZoom(1)}>+</button>
        </div> : onStories && (
          <button ref={storiesButtonRef} type="button" className="atlas-topbar__button atlas-stories-trigger"
            data-atlas-overlay aria-label="Stories & timeline" title="Stories & timeline"
            aria-expanded={storiesOpen} aria-controls={storiesOpen ? "atlas-reading-drawer" : undefined}
            onClick={onStories}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 6v14M3 5c3-1 6 0 9 1 3-1 6-2 9-1v13c-3-1-6 0-9 2-3-2-6-3-9-2V5Z" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
