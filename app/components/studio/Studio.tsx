"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRegionAreas } from "../../hooks/useRegionAreas";
import { regionCamera } from "../../lib/atlas/mapScene";
import { WritingPanel } from "./WritingPanel";
import { useStoryFile } from "../../hooks/useStoryFile";
import { DEFAULT_LAYER_VISIBILITY, STORY_HIDDEN_LAYERS } from "../../lib/atlas/constants";
import { StudioHeader } from "./StudioHeader";
import type {
  AtlasCoordinate,
  AtlasSceneRegion,
  AtlasMapScene,
  AtlasSceneCamera,
  BiblicalPlace,
  StudioHit,
} from "../../lib/atlas/types";
import { formatReference, parseReference } from "../../lib/scripture/references";
import { blankScene, type Scene } from "../../lib/studio/story";
import { AtlasMap } from "../atlas/AtlasMap";
import { ScriptureReader } from "../atlas/ScriptureReader";
import { Icon } from "./Icon";
import { Drawer } from "./Drawer";
import { RegionEditor } from "./RegionEditor";
import "./studio.css";

type Panel = "Scene" | "Place" | "Route" | "Region" | "Places" | "Routes" | "Regions" | "Preview";
type Menu = "add" | "scenes" | "file";
const icons = {
  Scene: "scene",
  Place: "places",
  Route: "routes",
  Region: "regions",
  Places: "places",
  Routes: "routes",
  Regions: "regions",
} as const;
type View = {
  panel: Panel;
  index: number;
  selected: string;
  query: string;
  routeLabel: string;
  route: (string | AtlasCoordinate)[];
};
const noop = () => {};
const titleOf = (s: Scene, i: number) => s.tab || s.title || "Scene " + (i + 1);
const move = <T,>(list: readonly T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

export default function Studio({
  places,
  mobile,
  exit,
}: {
  places: BiblicalPlace[];
  mobile: boolean;
  exit: () => void;
}) {
  const placeIds = useMemo(() => new Set(places.map((p) => p.id)), [places]);
  const { input, ...file } = useStoryFile(placeIds);
  const { draft, change, setNotice } = file;
  const [sceneId, setSceneId] = useState(draft.scenes[0].id);
  const index = Math.max(
    0,
    draft.scenes.findIndex((s) => s.id === sceneId),
  );
  const scene = draft.scenes[index];
  const map = scene.map;
  const [collapsed, setCollapsed] = useState(false);
  const [panel, setPanel] = useState<Panel>("Scene");
  const [menu, setMenu] = useState<Menu | null>(null);
  const [reading, setReading] = useState<boolean | null>(null);
  const [passage, setPassage] = useState("Luke 2");
  const [waypoint, setWaypoint] = useState("");
  const [address, setAddress] = useState("Luke 2");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [objectIndex, setObjectIndex] = useState(-1);
  const [routeLabel, setRouteLabel] = useState("");
  const [route, setRoute] = useState<(string | AtlasCoordinate)[]>([]);
  const [history, setHistory] = useState<View[]>([]);
  const [undoVersion, setUndoVersion] = useState(0);
  const [pendingRegion, setPendingRegion] = useState<AtlasSceneRegion>();
  const [focus, setFocus] = useState<AtlasSceneCamera>();
  const areaOf = useRegionAreas();
  function locateRegion(region: AtlasSceneRegion) {
    setFocus(regionCamera(region.anchor, areaOf(region)));
  }
  const [reset, setReset] = useState(0);

  const camera = useRef<(() => AtlasSceneCamera) | null>(null);
  const panels = useRef<HTMLDivElement>(null);
  const empty = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const routes = map.routes ?? [];
  const labels = routes.map((_, i) => scene.routeLabels?.[i] ?? "");
  const regions = map.regions ?? [];
  const ids = map.placeIds ?? [];
  const preview = panel === "Preview";
  const picking = panel === "Place" || panel === "Route";
  const stops = panel === "Route" ? route.filter((p) => typeof p === "string") : [];
  const display: AtlasMapScene = preview
    ? map
    : {
        ...map,
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: stops.length ? [...new Set([...ids, ...stops])] : ids,
        regions: pendingRegion ? [...regions, pendingRegion] : regions,
        routes:
          panel === "Route"
            ? [...routes.filter((_, i) => i !== objectIndex), ...(route.length > 1 ? [route] : [])]
            : routes,
      };

  useEffect(() => {
    const title = document.title;
    document.title = "THE STORY Studio";
    return () => {
      document.title = title;
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (menu) {
        setMenu(null);
        if (menu === "add") addButton.current?.focus();
      } else if (reading) {
        setReading(false);
        if (mobile) setCollapsed(false);
      } else setCollapsed(true);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [menu, reading, mobile]);

  function edit(patch: Partial<Scene>) {
    change({ ...draft, scenes: draft.scenes.map((s) => (s === scene ? { ...s, ...patch } : s)) });
  }
  function editMap(patch: Partial<AtlasMapScene>) {
    edit({ map: { ...map, ...patch } });
  }
  function open(next: Panel, i = -1, remember = true) {
    if (!remember || next === "Preview") setHistory([]);
    else if (remember && (next !== panel || i !== objectIndex))
      setHistory((h) => [...h.slice(-19), { panel, index: objectIndex, selected, query, route, routeLabel }]);
    setPendingRegion(undefined);
    if (next === "Region" && regions[i]) locateRegion(regions[i]);
    setCollapsed(false);
    setMenu(null);
    setPanel(next);
    setObjectIndex(i);
    setWaypoint("");
    setQuery("");
    setSelected("");
    if (next === "Route") {
      setRoute([...(routes[i] ?? [])]);
      setRouteLabel(labels[i] ?? "");
    }
    if (mobile && reading) setReading(false);
  }
  function back() {
    const last = history.at(-1);
    if (!last) return open("Scene", -1, false);
    open(last.panel, last.index, false);
    setHistory(history.slice(0, -1));
    setSelected(last.selected);
    setQuery(last.query);
    setRoute(last.route);
    setRouteLabel(last.routeLabel);
  }
  function go(s: Scene) {
    setSceneId(s.id);
    open(preview ? "Preview" : "Scene", -1, false);
    if (collapsed) setCollapsed(true);
  }
  function insert(copy = false) {
    const next = copy ? { ...scene, id: crypto.randomUUID(), title: scene.title + " copy" } : blankScene();
    const scenes = [...draft.scenes];
    scenes.splice(index + 1, 0, next);
    change({ ...draft, scenes });
    go(next);
  }
  function read(value: string) {
    const parsed = parseReference(value);
    if (!parsed) return setNotice("Enter a passage such as Luke 2:1–7.");
    setAddress(value);
    setPassage(formatReference(parsed));
    setReading(true);
    setMenu(null);
    if (mobile) setCollapsed(true);
  }
  function attach(values: string[]) {
    const parsed = values.map(parseReference);
    if (values.some((v) => v.length > 120) || parsed.some((v) => !v)) return setNotice("Enter a valid passage.");
    const added = parsed.map((value) => formatReference(value!));
    const references = [...new Set([...scene.references, ...added])];
    if (references.length !== scene.references.length) edit({ references });
    setNotice("Attached " + added.join(", "));
  }
  function highlight(keys: string[], color?: string) {
    const highlights = { ...scene.highlights };
    for (const key of keys) {
      if (color) highlights[key] = color;
      else delete highlights[key];
    }
    edit({ highlights });
  }
  function pick(p: BiblicalPlace, locate = true) {
    if (locate) setFocus({ kind: "center", center: [p.longitude, p.latitude], zoom: 5.5 });
    if (panel === "Route") {
      setRoute([...route, p.id]);
      setQuery("");
      return;
    }
    if (!ids.includes(p.id)) editMap({ placeIds: [...ids, p.id] });
    setSelected(p.id);
    setQuery("");
  }
  function tap(place: BiblicalPlace | null, hit: StudioHit) {
    setMenu(null);
    if (preview || (mobile && reading)) return;
    if (panel === "Route") {
      if (place) pick(place, false);
      else setRoute([...route, hit.coordinate]);
    } else if (place && (ids.includes(place.id) || panel === "Place")) {
      open("Place");
      pick(place, false);
    } else if (hit.route !== undefined) open("Route", hit.route);
    else if (hit.region !== undefined && hit.region >= 0 && hit.region < regions.length) open("Region", hit.region);
  }
  function removePlace(id: string) {
    if (
      routes.some((r) => r.includes(id)) &&
      !confirm("Removing this place also removes every route using it. Continue?")
    )
      return;
    edit({
      routeLabels: labels.filter((_, i) => !routes[i].includes(id)),
      map: {
        ...map,
        placeIds: ids.filter((v) => v !== id),
        routes: routes.filter((r) => !r.includes(id)),
        proposedPlaceIds: map.proposedPlaceIds?.filter((v) => v !== id),
      },
    });
    open("Scene", -1, false);
  }
  const remove =
    panel === "Place" && ids.includes(selected)
      ? () => removePlace(selected)
      : panel === "Route" && routes[objectIndex]
        ? () => {
            edit({
              routeLabels: labels.filter((_, i) => i !== objectIndex),
              map: { ...map, routes: routes.filter((_, i) => i !== objectIndex) },
            });
            open("Scene", -1, false);
          }
        : panel === "Region" && regions[objectIndex]
          ? () => {
              editMap({ regions: regions.filter((_, i) => i !== objectIndex) });
              open("Scene", -1, false);
            }
          : undefined;
  function addWaypoint() {
    const parts = waypoint.split(",").map((s) => s.trim());
    const [x, y] = parts.map(Number);
    if (parts.length !== 2 || parts.includes("") || !(Math.abs(x) <= 180 && Math.abs(y) <= 90))
      return setNotice("Use longitude, latitude.");
    setRoute([...route, [x, y]]);
    setWaypoint("");
    setNotice("");
  }
  function pop(kind: Menu) {
    setMenu(menu === kind ? null : kind);
  }
  const place = byId.get(selected);
  const matches = query.trim()
    ? places.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())).slice(0, 12)
    : [];
  const name = (id: string) => map.placeNames?.[id] || byId.get(id)?.name || id;
  const stopName = (p: string | AtlasCoordinate) =>
    typeof p === "string" ? name(p) : p.map((v) => v.toFixed(3)).join(", ");
  function leave() {
    if (file.local || !file.dirty || confirm("Local recovery is unavailable. Leave without saving?")) exit();
  }

  const closeBible = () => {
    setReading(false);
    if (mobile) setCollapsed(false);
  };
  const toggleBible = () => {
    setReading(!reading);
    if (mobile && !reading) setCollapsed(true);
    setMenu(null);
  };
  const readyMap = useCallback(() => setReady(true), []);
  const failMap = useCallback(() => setFailed(true), []);
  return (
    <main
      className="atlas-shell studio"
      data-preview={preview || undefined}
      data-reading={!!reading || undefined}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest(".studio-pop")) setMenu(null);
      }}
    >
      <AtlasMap
        terrain="B"
        water="A"
        places={places}
        layerVisibility={DEFAULT_LAYER_VISIBILITY}
        selectedPlace={null}
        mobile={mobile}
        zoomCommand={null}
        readingDrawerRef={panels}
        placeOverlayRef={empty}
        anchorPlace={false}
        focusSelectedPlace={false}
        scene={display}
        resetVersion={reset}
        onMapReady={readyMap}
        onBaseStyleError={failMap}
        onExplore={noop}
        onMapTap={tap}
        editorFocus={focus}
        captureRef={camera}
        editing={!preview}
      />
      <StudioHeader
        input={input}
        file={{
          ...file,
          undo: () => {
            file.undo();
            setUndoVersion((v) => v + 1);
            setPendingRegion(undefined);
          },
        }}
        preview={preview}
        expanded={menu === "file"}
        toggle={() => pop("file")}
        dismiss={() => setMenu(null)}
        leave={leave}
        onLoad={() => {
          setSceneId("");
          open("Scene", -1, false);
          setReset((n) => n + 1);
        }}
        onPreview={() => {
          open(preview ? "Scene" : "Preview", -1, false);
          setReset((n) => n + 1);
        }}
      >
        <nav className="scene-switch" aria-label="Scene navigation">
          <button aria-label="Previous scene" disabled={!index} onClick={() => go(draft.scenes[index - 1])}>
            <Icon name="previous" />
          </button>
          <div className="studio-pop">
            <input
              aria-label="Scene title"
              onDoubleClick={(e) => e.currentTarget.select()}
              readOnly={preview}
              value={scene.title}
              placeholder={"Scene " + (index + 1)}
              onChange={(e) => edit({ title: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
            <button
              aria-label="Scene picker"
              title="Manage scenes"
              aria-expanded={menu === "scenes"}
              onClick={() => pop("scenes")}
            >
              {index + 1} / {draft.scenes.length} <Icon name="down" />
            </button>
            {menu === "scenes" && (
              <div className="studio-list">
                {draft.scenes.map((s, i) => (
                  <button key={s.id} aria-current={s === scene} onClick={() => go(s)}>
                    {s.chapter && s.chapter + " · "}
                    {titleOf(s, i)}
                  </button>
                ))}
                {!preview && (
                  <>
                    <hr />
                    <button onClick={() => insert()}>
                      <Icon name="plus" />
                      New scene
                    </button>
                    <button onClick={() => insert(true)}>
                      <Icon name="copy" />
                      Duplicate scene
                    </button>
                    {[-1, 1].map((d) => (
                      <button
                        key={d}
                        disabled={!draft.scenes[index + d]}
                        onClick={() => change({ ...draft, scenes: move(draft.scenes, index, index + d) })}
                      >
                        <Icon name={d < 0 ? "up" : "down"} />
                        {d < 0 ? "Move up" : "Move down"}
                      </button>
                    ))}
                    <button
                      disabled={draft.scenes.length === 1}
                      onClick={() => {
                        if (!confirm("Delete this scene?")) return;
                        const scenes = draft.scenes.filter((s) => s !== scene);
                        change({ ...draft, scenes });
                        go(scenes[Math.max(0, index - 1)]);
                      }}
                    >
                      <Icon name="trash" />
                      Delete scene
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <button
            aria-label="Next scene"
            disabled={!draft.scenes[index + 1]}
            onClick={() => go(draft.scenes[index + 1])}
          >
            <Icon name="next" />
          </button>
        </nav>
      </StudioHeader>
      {(failed || file.notice || !file.local) && (
        <div role="status" className="studio-feedback">
          {failed ? "Map unavailable" : file.notice || "Recovery unavailable · save before leaving"}
        </div>
      )}
      <div ref={panels}>
        <Drawer side="left" title="Bible" hidden={!reading} toggle={toggleBible}>
          {reading !== null ? (
            <ScriptureReader
              key={scene.id + ":" + passage}
              value={passage}
              fromPlace={false}
              mobile={false}
              onRead={read}
              compactBooks={mobile}
              onClose={closeBible}
              onAttach={preview ? undefined : attach}
              highlights={scene.highlights}
              onHighlight={highlight}
            />
          ) : null}
        </Drawer>
        <Drawer
          side="right"
          title={
            panel === "Preview"
              ? draft.title && draft.title !== scene.title
                ? draft.title
                : "Preview"
              : panel || "Scene"
          }
          hidden={collapsed}
          toggle={() => {
            setCollapsed(!collapsed);
            if (mobile) setReading(false);
            setMenu(null);
          }}
          tools={
            !preview && (
              <div className="map-tools">
                <button
                  className="capture"
                  disabled={!ready}
                  aria-label="Return to scene view"
                  data-tip="Return to scene view"
                  onClick={() => setReset((n) => n + 1)}
                >
                  <Icon name="target" />
                </button>
                <button
                  className="capture"
                  disabled={!ready}
                  aria-label="Capture camera"
                  data-tip="Capture camera"
                  onClick={() => {
                    if (camera.current) {
                      editMap({ camera: camera.current() });
                      setNotice("Camera captured");
                    }
                  }}
                >
                  <Icon name="camera" />
                </button>
                <div
                  className="studio-pop"
                  onPointerEnter={(e) => {
                    if (!mobile && e.pointerType === "mouse" && !menu) setMenu("add");
                  }}
                  onPointerLeave={(e) => {
                    if (
                      !mobile &&
                      e.pointerType === "mouse" &&
                      menu === "add" &&
                      !e.currentTarget.contains(document.activeElement)
                    )
                      setMenu(null);
                  }}
                >
                  <button
                    ref={addButton}
                    aria-label="Add to map"
                    title="Add to map"
                    aria-expanded={menu === "add"}
                    onClick={() => setMenu(mobile && menu === "add" ? null : "add")}
                  >
                    <Icon name="plus" />
                  </button>
                  {menu === "add" && (
                    <div className="studio-list">
                      {(["Place", "Route", "Region"] as const).map((t) => (
                        <button key={t} onClick={() => open(t)}>
                          <Icon name={icons[t]} />
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          }
          tabs={
            !preview ? (
              <>
                {history.length > 0 && (
                  <button onClick={back} aria-label="Previous view" title="Previous view">
                    <Icon name="back" />
                  </button>
                )}
                <h2>{panel === "Scene" ? "Scene details" : panel}</h2>
                {(["Scene", "Places", "Routes", "Regions"] as const).map((kind) => (
                  <button
                    key={kind}
                    title={kind === "Scene" ? "Scene details" : kind}
                    aria-label={kind === "Scene" ? "Scene details" : kind}
                    aria-pressed={panel === kind}
                    onClick={() => open(kind)}
                  >
                    <Icon name={icons[kind]} />
                  </button>
                ))}
              </>
            ) : undefined
          }
        >
          {(panel === "Scene" || panel === "Preview") && (
            <WritingPanel
              panel={panel}
              draft={draft}
              index={index}
              edit={edit}
              attach={(value) => attach([value])}
              read={read}
              address={address}
              setAddress={setAddress}
            />
          )}
          {panel === "Route" && (
            <label>
              Route label
              <input
                placeholder="Optional · editor only"
                value={routeLabel}
                onChange={(e) => setRouteLabel(e.target.value)}
              />
            </label>
          )}
          {picking && (
            <>
              <p>
                {panel === "Route"
                  ? "Choose stops or tap empty map locations for waypoints."
                  : "Select a search result to add it to this scene."}
              </p>
              <input
                type="search"
                aria-label="Find a place"
                placeholder="Find a place…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {matches.map((p) => (
                <button className="result" key={p.id} onClick={() => pick(p)}>
                  {p.name} · {p.latitude.toFixed(2)}, {p.longitude.toFixed(2)}
                </button>
              ))}
            </>
          )}
          {panel === "Place" && place && (
            <>
              <h3>{name(place.id)}</h3>
              <p>
                {place.modernName} · {place.latitude.toFixed(3)}, {place.longitude.toFixed(3)}
              </p>
              {ids.includes(place.id) && (
                <>
                  <label>
                    Display name
                    <input
                      value={map.placeNames?.[selected] ?? place.name}
                      onChange={(e) => editMap({ placeNames: { ...map.placeNames, [selected]: e.target.value } })}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={map.proposedPlaceIds?.includes(selected) ?? false}
                      onChange={(e) =>
                        editMap({
                          proposedPlaceIds: e.target.checked
                            ? [...(map.proposedPlaceIds ?? []), selected]
                            : map.proposedPlaceIds?.filter((id) => id !== selected),
                        })
                      }
                    />{" "}
                    Proposed identification
                  </label>
                </>
              )}
            </>
          )}
          {panel === "Route" && (
            <>
              <form
                className="lookup"
                onSubmit={(e) => {
                  e.preventDefault();
                  addWaypoint();
                }}
              >
                <input
                  aria-label="Waypoint coordinates"
                  placeholder="Longitude, latitude"
                  value={waypoint}
                  onChange={(e) => setWaypoint(e.target.value)}
                />
                <button>Waypoint</button>
              </form>
              {route.map((stop, i) => (
                <div key={i} className="object-row">
                  {stopName(stop)}
                  <button disabled={!i} aria-label="Move stop earlier" onClick={() => setRoute(move(route, i, i - 1))}>
                    ↑
                  </button>
                  <button
                    disabled={i === route.length - 1}
                    aria-label="Move stop later"
                    onClick={() => setRoute(move(route, i, i + 1))}
                  >
                    ↓
                  </button>
                  <button aria-label="Remove stop" onClick={() => setRoute(route.filter((_, j) => i !== j))}>
                    ×
                  </button>
                </div>
              ))}
              <button
                className="primary"
                disabled={route.length < 2}
                onClick={() => {
                  edit({
                    routeLabels:
                      objectIndex < 0
                        ? [...labels, routeLabel]
                        : labels.map((v, i) => (i === objectIndex ? routeLabel : v)),
                    map: {
                      ...map,
                      routes:
                        objectIndex < 0 ? [...routes, route] : routes.map((r, i) => (i === objectIndex ? route : r)),
                      placeIds: [...new Set([...ids, ...route.filter((p) => typeof p === "string")])],
                    },
                  });
                  open("Scene", -1, false);
                }}
              >
                {objectIndex < 0 ? "Add route" : "Update route"}
              </button>
            </>
          )}
          {panel === "Region" && (
            <>
              <RegionEditor
                key={objectIndex + ":" + undoVersion}
                region={regions[objectIndex]}
                preview={setPendingRegion}
                locate={locateRegion}
                save={(region) => {
                  if (objectIndex < 0 || !regions[objectIndex]) {
                    editMap({ regions: [...regions, region] });
                    setPendingRegion(undefined);
                    setObjectIndex(regions.length);
                  } else editMap({ regions: regions.map((r, i) => (i === objectIndex ? region : r)) });
                }}
              />
            </>
          )}
          {remove && (
            <button className="delete-object" onClick={remove}>
              <Icon name="trash" />
              Remove {panel.toLowerCase()}
            </button>
          )}
          {panel === "Places" && !ids.length && <p>Use + to add a place.</p>}
          {panel === "Routes" && !routes.length && <p>Use + to add a route.</p>}
          {panel === "Regions" && !regions.length && <p>Use + to add a region.</p>}
          {panel === "Places" && ids.length > 0 && (
            <div className="object-table place-table">
              <div>
                <span>Name</span>
                <span>Latitude</span>
                <span>Longitude</span>
              </div>
              {ids.map((id) => {
                const item = byId.get(id);
                return (
                  <button
                    key={id}
                    aria-label={name(id)}
                    onClick={() => {
                      open("Place");
                      if (item) pick(item);
                    }}
                  >
                    <span>
                      {name(id)}
                      {map.proposedPlaceIds?.includes(id) ? " (proposed)" : ""}
                    </span>
                    <span>{item?.latitude.toFixed(3)}</span>
                    <span>{item?.longitude.toFixed(3)}</span>
                  </button>
                );
              })}
            </div>
          )}
          {panel === "Routes" && routes.length > 0 && (
            <div className="object-table route-table">
              <div>
                <span>Label</span>
                <span>From</span>
                <span>To</span>
              </div>
              {routes.map((r, i) => (
                <button key={i} onClick={() => open("Route", i)}>
                  <span>{labels[i] || "Route " + (i + 1)}</span>
                  <span>{stopName(r[0])}</span>
                  <span>{stopName(r.at(-1)!)}</span>
                </button>
              ))}
            </div>
          )}
          {panel === "Regions" && regions.length > 0 && (
            <div className="object-table region-table">
              <div>
                <span>Color</span>
                <span>Name</span>
                <span>GeoJSON</span>
              </div>
              {regions.map((r, i) => {
                const area = areaOf(r);
                return (
                  <button key={i} aria-label={r.name} onClick={() => open("Region", i)}>
                    <span
                      className="region-swatch"
                      style={{ backgroundColor: r.color ?? "#d8ac61" }}
                      title={r.color ?? "Ochre"}
                    />
                    <span>{r.name}</span>
                    <span className="region-data">
                      {area
                        ? area.type +
                          " · " +
                          JSON.stringify(area.type === "Polygon" ? area.coordinates[0][0] : area.coordinates[0][0][0])
                        : (r.shapePlaceId ?? "Label only")}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Drawer>
      </div>
    </main>
  );
}
