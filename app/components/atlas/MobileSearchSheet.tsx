"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { AtlasSearch } from "./AtlasSearch";

export function MobileSearchSheet({ onClose, ...search }: ComponentProps<typeof AtlasSearch>) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const viewport = window.visualViewport;
    function fitVisibleViewport() {
      if (!dialog || !viewport) return;
      dialog.style.setProperty("--search-viewport-top", `${viewport.offsetTop}px`);
      dialog.style.setProperty("--search-viewport-height", `${viewport.height}px`);
    }
    fitVisibleViewport();
    viewport?.addEventListener("resize", fitVisibleViewport);
    viewport?.addEventListener("scroll", fitVisibleViewport);
    dialog.showModal();
    dialog.querySelector("input")?.focus({ preventScroll: true });
    return () => {
      viewport?.removeEventListener("resize", fitVisibleViewport);
      viewport?.removeEventListener("scroll", fitVisibleViewport);
      dialog.close();
    };
  }, []);

  return (
    <dialog ref={ref} className="mobile-search-sheet" data-atlas-overlay aria-labelledby="mobile-search-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="mobile-search-sheet__header">
        <h2 id="mobile-search-title">Search</h2>
        <button type="button" className="place-drawer__close" onClick={onClose} aria-label="Close search">×</button>
      </div>
      <AtlasSearch {...search} onClose={onClose} sheet />
    </dialog>
  );
}
