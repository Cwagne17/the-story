import type { ComponentProps, RefObject } from "react";
import { AtlasSearch } from "./AtlasSearch";

type AtlasTopBarProps = {
  mobile: boolean;
  onReset: () => void;
  search: ComponentProps<typeof AtlasSearch>;
  onZoom: (delta: 1 | -1) => void;
  onStories?: () => void;
  storiesButtonRef: RefObject<HTMLButtonElement | null>;
};

export function AtlasTopBar({ mobile, onReset, search, onZoom, onStories, storiesButtonRef }: AtlasTopBarProps) {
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
            aria-expanded={false}
            onClick={onStories}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 6v12m5-12h7m-7 6h5m-5 6h7" />
              <circle cx="7" cy="6" r="1.6" fill="var(--atlas-surface)" />
              <circle cx="7" cy="12" r="1.6" fill="var(--atlas-surface)" />
              <circle cx="7" cy="18" r="1.6" fill="var(--atlas-surface)" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
