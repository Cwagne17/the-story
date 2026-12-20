import { useState, type ReactNode } from "react";

export function Drawer({
  side,
  title,
  hidden,
  close,
  children,
}: {
  side: "left" | "right";
  title: string;
  hidden: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(368);
  const direction = side === "left" ? 1 : -1;
  const resize = (value: number) => setWidth(Math.min(620, Math.max(296, value)));
  return (
    <section className={"studio-drawer " + side} style={{ width }} aria-label={title} hidden={hidden}>
      <div
        className="grip"
        role="separator"
        tabIndex={0}
        aria-label={"Resize " + title}
        aria-orientation="vertical"
        aria-valuemin={296}
        aria-valuemax={620}
        aria-valuenow={width}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const rect = e.currentTarget.parentElement!.getBoundingClientRect();
          resize(side === "left" ? e.clientX - rect.left : rect.right - e.clientX);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            resize(width + direction * (e.key === "ArrowLeft" ? -16 : 16));
          }
        }}
      />
      <div className="drawer-heading">
        <h2>{title}</h2>
        <button onClick={close} aria-label={"Collapse " + title}>
          ×
        </button>
      </div>
      <div className="drawer-body">{children}</div>
    </section>
  );
}
