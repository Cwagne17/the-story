"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

import { stepSheet, swipeSheet, type SheetStop } from "../../lib/atlas/sheet";

export function ResponsiveSheet({ mobile, labelId, className, header, children, onClose, focusOnOpen,
  initialStop = "collapsed", subject = "place", closeLabel = "Close place details" }: {
  mobile: boolean;
  labelId: string;
  className: string;
  header: ReactNode;
  children: ReactNode;
  onClose: () => void;
  focusOnOpen?: boolean;
  initialStop?: SheetStop;
  subject?: string;
  closeLabel?: string;
}) {
  const [size, setSize] = useState<SheetStop>(initialStop);
  const gesture = useRef<{ id: number; startY: number; moved: boolean } | null>(null);
  const close = useRef<HTMLButtonElement>(null);

  const handle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusOnOpen || document.activeElement === document.body) close.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);

  function finishGesture(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (drag?.id !== event.pointerId) return;
    const next = swipeSheet(size, event.clientY - drag.startY);
    drag.moved = next !== null;
    if (next === "dismiss") onClose();
    else if (next) setSize(next);
  }

  return (
    <aside className={className} aria-labelledby={labelId} data-sheet={mobile ? size : undefined}>
      <div className="responsive-sheet__header">
        {mobile && <div className="responsive-sheet__controls">
          <button ref={handle} type="button" className="responsive-sheet__handle"
            aria-label={`${size === "full" ? "Collapse" : "Expand"} ${subject} sheet`}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              gesture.current = { id: event.pointerId, startY: event.clientY, moved: false };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerUp={finishGesture} onPointerCancel={() => { gesture.current = null; }}
            onClick={(event) => {
              if (event.detail === 0 || !gesture.current?.moved) setSize(stepSheet(size, size === "full" ? -1 : 1));
              gesture.current = null;
            }}><span aria-hidden="true" /></button>
          {size === "expanded" && <button type="button" className="responsive-sheet__collapse"
            aria-label={`Collapse ${subject} sheet`} onClick={() => {
              setSize("collapsed");
              handle.current?.focus({ preventScroll: true });
            }}>⌄</button>}
        </div>}
        <button ref={close} type="button" className="place-drawer__close" onClick={onClose}
          aria-label={closeLabel}>×</button>
        {header}
      </div>
      <div className="responsive-sheet__body" inert={mobile && size === "collapsed"}
        tabIndex={mobile && size !== "collapsed" ? 0 : undefined} aria-label={mobile && size !== "collapsed" ? `${subject === "place" ? "Place information" : subject}` : undefined}>
        {children}
      </div>
    </aside>
  );
}
