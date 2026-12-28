import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { useState, type ReactNode } from "react";

export function Drawer({
  side,
  title,
  hidden,
  toggle,
  tabs,
  tools,
  children,
}: {
  side: "left" | "right";
  title: string;
  hidden: boolean;
  toggle: () => void;
  tabs?: ReactNode;
  tools?: ReactNode;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(side === "right" ? 540 : 460);
  const direction = side === "left" ? 1 : -1;
  const resize = (value: number) => setWidth(Math.min(620, Math.max(296, value)));
  return (
    <div className={"studio-drawer " + side} style={{ width }} data-closed={hidden || undefined}>
      <Button
        className="drawer-tab"
        onClick={toggle}
        aria-expanded={!hidden}
        aria-controls={"drawer-" + side}
        aria-label={
          side === "left" ? (hidden ? "Bible" : "Collapse Bible") : hidden ? "Open editor" : "Collapse editor"
        }
        title={hidden ? (side === "left" ? "Bible" : "Open editor") : "Collapse drawer"}
      >
        <Icon name={side === "left" ? "book" : "drawer"} />
      </Button>
      {tools}
      <section id={"drawer-" + side} aria-label={title} inert={hidden}>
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
        <div className="drawer-heading">{tabs ?? <h2>{title}</h2>}</div>
        <div className="drawer-body">{children}</div>
      </section>
    </div>
  );
}
