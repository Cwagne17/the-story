import { Button } from "../ui/Button";
import { useState } from "react";
import "./feature-highlights.css";

const dismissalKey = "the-story:highlights:0.4";

export function FeatureHighlights({ openStudio, openTimeline }: {
  openStudio: () => void;
  openTimeline: () => void;
}) {
  const features = [
    {
      title: "Timeline", action: "Open Timeline", open: openTimeline,
      image: "/timeline-preview.jpg", alt: "The Neo-Assyrian Empire and its neighbors in 700 BCE",
      description: "Drag the timeline to see how borders changed from 3400 BCE to 2024 CE.",
    },
    {
      title: "Story Studio", action: "Open Studio", open: openStudio,
      image: "/studio-preview.jpg", alt: "Studio showing Luke 2 alongside a map of the journey to Bethlehem",
      description: "Map a journey, highlight Scripture and save your story on this device.",
    },
  ];
  const [index, setIndex] = useState(0);
  const feature = features[index];
  const move = (step: number) => setIndex(current => (current + step + features.length) % features.length);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(dismissalKey) === "1";
    } catch {
      return false;
    }
  });
  function dismiss() {
    setDismissed(true);
    try {
      sessionStorage.setItem(dismissalKey, "1");
    } catch {
      // Keep the current view usable when storage is unavailable.
    }
  }
  if (dismissed) return null;
  return (
    <aside className="feature-highlights" aria-label="New in The Story" data-atlas-overlay>
      <div className="feature-image">
        <img src={feature.image} width={1440} height={900} alt={feature.alt} />
        <div className="feature-nav" role="group" aria-label="Feature highlights">
          <Button aria-label="Previous feature" onClick={() => move(-1)}>‹</Button>
          <span>{index + 1} / {features.length}</span>
          <Button aria-label="Next feature" onClick={() => move(1)}>›</Button>
        </div>
      </div>
      <Button aria-label="Dismiss feature highlights" onClick={dismiss}>×</Button>
      <div className="feature-copy">
        <small>New in 0.4.0</small>
        <div aria-live="polite" aria-atomic="true">
          <h2>{feature.title}</h2>
          <p>{feature.description}</p>
        </div>
        <Button onClick={() => { dismiss(); feature.open(); }}>{feature.action} <span aria-hidden>→</span></Button>
      </div>
    </aside>
  );
}
