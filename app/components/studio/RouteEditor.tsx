import { Button } from "../ui/Button";
import type { ReactNode } from "react";
import type { AtlasCoordinate, RouteStyle } from "../../lib/atlas/types";
import { move } from "../../lib/studio/order";
import { LookupForm } from "../ui/LookupForm";
import { ColorPicker } from "./ColorPicker";

type Stop = AtlasCoordinate | string;

export function RouteEditor({
  route, routeLabel, routeStyle, editing, setLabel, setStyle, setRoute,
  stopName, waypoint, setWaypoint, addWaypoint, save, children,
}: {
  route: Stop[];
  routeLabel: string;
  routeStyle: RouteStyle;
  editing: boolean;
  setLabel: (label: string) => void;
  setStyle: (style: RouteStyle) => void;
  setRoute: (stops: Stop[]) => void;
  stopName: (stop: Stop) => string;
  waypoint: string;
  setWaypoint: (value: string) => void;
  addWaypoint: () => void;
  save: () => void;
  children: ReactNode;
}) {
  return <>
    <label>
      Route label
      <input
        placeholder="Optional · editor only"
        value={routeLabel}
        onChange={(e) => setLabel(e.target.value)}
      />
    </label>
    <div className="route-style">
      <ColorPicker value={routeStyle.color} change={(color) => setStyle({ ...routeStyle, color })} />
      <div role="group" aria-label="Line style">
        {(["solid", "dotted"] as const).map((line) => (
          <Button
            key={line}
            aria-pressed={routeStyle.line === line}
            onClick={() => setStyle({ ...routeStyle, line })}
          >
            <span style={{ borderTopStyle: line }} />
            {line === "solid" ? "Solid" : "Dotted"}
          </Button>
        ))}
      </div>
    </div>
    {children}
    <LookupForm label="Waypoint coordinates" placeholder="Latitude, longitude" action="Add waypoint"
      value={waypoint} change={setWaypoint} submit={addWaypoint} />
    {route.map((stop, i) => (
      <div key={i} className="object-row">
        {stopName(stop)}
        <Button disabled={!i} aria-label="Move stop earlier" onClick={() => setRoute(move(route, i, i - 1))}>
          ↑
        </Button>
        <Button
          disabled={i === route.length - 1}
          aria-label="Move stop later"
          onClick={() => setRoute(move(route, i, i + 1))}
        >
          ↓
        </Button>
        <Button
          disabled={editing && route.length <= 2}
          aria-label="Remove stop"
          onClick={() => setRoute(route.filter((_, j) => i !== j))}
        >
          ×
        </Button>
      </div>
    ))}
    {!editing && (
      <Button
        variant="primary"
        disabled={route.length < 2}
        onClick={save}
      >
        Add route
      </Button>
    )}
  </>;
}
