import Image from "next/image";
import { useState } from "react";
import "./studio-feature.css";

const dismissalKey = "the-story:studio-intro:0.3";

export function StudioFeature({ open }: { open: () => void }) {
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
    <aside className="studio-feature" aria-label="New in The Story" data-atlas-overlay>
      <Image src="/studio-preview.jpg" width={1440} height={900} unoptimized
        alt="Studio showing Luke 2 alongside a map of the journey to Bethlehem" />
      <button aria-label="Dismiss Studio introduction" onClick={dismiss}>×</button>
      <div>
        <small>New in 0.3.0</small>
        <h2>Story Studio</h2>
        <p>Map a journey, highlight Scripture and save your story on this device.</p>
        <button onClick={() => { dismiss(); open(); }}>Open Studio <span aria-hidden>→</span></button>
      </div>
    </aside>
  );
}
