"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HistoryYear } from "./HistoryYear";
import { HistoryCredit } from "../atlas/HistoryTimeline";
import { usePolities } from "../../hooks/usePolities";
import { resolvePolity, formatYear } from "../../lib/atlas/history";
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
  RouteStyle,
  ScenePlace,
} from "../../lib/atlas/types";
import { formatReference, parseReference } from "../../lib/scripture/references";
import { blankScene, type Scene } from "../../lib/studio/story";
import { AtlasMap } from "../atlas/AtlasMap";
import { ScriptureReader } from "../atlas/ScriptureReader";
import { ColorPicker } from "./ColorPicker";
import { PlaceEditor } from "./PlaceEditor";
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
const defaultRoute: RouteStyle = { color: "#f2d69a", line: "dotted" };
type View = {
  routeStyle: RouteStyle;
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
  const [newStyle, setNewStyle] = useState(defaultRoute);
  const [newLabel, setNewLabel] = useState("");
  const [newStops, setNewStops] = useState<(string | AtlasCoordinate)[]>([]);
  const [history, setHistory] = useState<View[]>([]);
  const [undoVersion, setUndoVersion] = useState(0);
  const [pendingRegion, setPendingRegion] = useState<AtlasSceneRegion>();
  const [focus, setFocus] = useState<AtlasSceneCamera>();
  const year = scene.year ?? draft.year;
  const polities = usePolities(year);
  const areaOf = useRegionAreas();
  function locateRegion(region: AtlasSceneRegion) {
    const resolved = resolvePolity(region, polities.rows);
    if (!resolved.unavailable) setFocus(regionCamera(resolved.anchor, areaOf(resolved)));
  }
  const [reset, setReset] = useState(0);

  const camera = useRef<(() => AtlasSceneCamera) | null>(null);
  const panels = useRef<HTMLDivElement>(null);
  const empty = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const byId = useMemo(() => new Map(places.map(p=>[p.id,p])),[places]);
  const lookup=(id:string)=>byId.get(id)??map.customPlaces?.find(p=>p.id===id);
  const routes = map.routes ?? [];
  const labels = routes.map((_, i) => scene.routeLabels?.[i] ?? "");
  const styles = routes.map((_, i) => map.routeStyles?.[i] ?? defaultRoute);
  const editingRoute = panel === "Route" && !!routes[objectIndex];
  const route = editingRoute ? [...routes[objectIndex]] : newStops;
  const routeStyle = editingRoute ? styles[objectIndex] : newStyle;
  const routeLabel = editingRoute ? labels[objectIndex] : newLabel;
  const regions = map.regions ?? [];
  const ids = map.placeIds ?? [];
  const preview = panel === "Preview";
  const picking = (panel === "Place" && !ids.includes(selected)) || panel === "Route";
  const stops = panel === "Route" ? route.filter((p) => typeof p === "string") : [];
  const working: AtlasMapScene = preview
    ? map
    : {
        ...map,
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: stops.length ? [...new Set([...ids, ...stops])] : ids,
        regions: pendingRegion ? [...regions, pendingRegion] : regions,
        routes: panel === "Route" && !editingRoute && route.length > 1 ? [...routes, route] : routes,
        routeStyles: panel === "Route" && !editingRoute ? [...styles, routeStyle] : styles,
      };

  const display = { ...working, regions: working.regions?.map(r => resolvePolity(r, polities.rows)) };
  const missing = display.regions?.filter(r => r.unavailable).map(r => r.polity);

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
      setHistory((h) => [
        ...h.slice(-19),
        { panel, index: objectIndex, selected, query, route, routeLabel, routeStyle },
      ]);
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
      setNewStops([]);
      setNewLabel("");
      setNewStyle(defaultRoute);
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
    setNewStops(last.route);
    setNewLabel(last.routeLabel);
    setNewStyle(last.routeStyle);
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
  function commitRoute(next = route, label = routeLabel, style = routeStyle) {
    const i = editingRoute ? objectIndex : routes.length;
    const paths = [...routes];
    paths[i] = next;
    const names = [...labels];
    names[i] = label;
    const looks = [...styles];
    looks[i] = style;
    edit({
      routeLabels: names,
      map: {
        ...map,
        routes: paths,
        routeStyles: looks,
        placeIds: [...new Set([...ids, ...next.filter((p) => typeof p === "string")])],
      },
    });
  }
  function setRoute(next: (string | AtlasCoordinate)[]) {
    if (editingRoute) commitRoute(next);
    else setNewStops(next);
  }
  function setStyle(value: RouteStyle) {
    if (editingRoute) commitRoute(route, routeLabel, value);
    else setNewStyle(value);
  }
  function createPlace(name: string, longitude: number, latitude: number, locate = true) {
    const id = "custom-" + crypto.randomUUID();
    editMap({ customPlaces: [...(map.customPlaces ?? []), { id, name, latitude, longitude }], placeIds: [...ids, id] });
    setQuery("");
    setSelected(id);
    if (locate) setFocus({ kind: "center", center: [longitude, latitude], zoom: 5.5 });
  }
  function pick(p: ScenePlace, locate = true) {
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
  function tap(pin: BiblicalPlace | null, hit: StudioHit) {
    const place = hit.customId ? lookup(hit.customId) : pin;
    setMenu(null);
    if (preview || (mobile && reading)) return;
    if (panel === "Route") {
      if (place) pick(place, false);
      else setRoute([...route, hit.coordinate]);
    } else if (place && (ids.includes(place.id) || panel === "Place")) {
      open("Place");
      pick(place, false);
    } else if (panel === "Place" && !ids.includes(selected)) {
      const [lng, lat] = hit.coordinate;
      createPlace("Custom place", Number(lng.toFixed(6)), Number(lat.toFixed(6)), false);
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
        customPlaces: map.customPlaces?.filter((p) => p.id !== id),
        placeColors: Object.fromEntries(Object.entries(map.placeColors ?? {}).filter(([key]) => key !== id)),
        routeStyles: styles.filter((_, i) => !routes[i].includes(id)),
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
              map: {
                ...map,
                routeStyles: styles.filter((_, i) => i !== objectIndex),
                routes: routes.filter((_, i) => i !== objectIndex),
              },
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
    const [y, x] = parts.map(Number);
    if (parts.length !== 2 || parts.includes("") || !(Math.abs(x) <= 180 && Math.abs(y) <= 90))
      return setNotice("Use latitude (−90 to 90), longitude (−180 to 180).");
    setRoute([...route, [x, y]]);
    setWaypoint("");
    setNotice("");
  }
  function pop(kind: Menu) {
    setMenu(menu === kind ? null : kind);
  }
  const place = lookup(selected);
  const matches = query.trim()
    ? (panel === "Route" ? [...(map.customPlaces??[]),...places] : places)
        .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 12)
    : [];
  const name = (id: string) => map.placeNames?.[id] || lookup(id)?.name || id;
  const stopName = (p: string | AtlasCoordinate) =>
    typeof p === "string" ? name(p) : [p[1], p[0]].map((v) => v.toFixed(3)).join(", ");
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
  const readyMap = useCallback(() => setReady(true), [setReady]);
  const failMap = useCallback(() => setFailed(true), [setFailed]);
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
        returnToScene={() => setReset((n) => n + 1)}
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
              data-tip="Manage scenes"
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
          {remove && (
            <button
              className="delete-object"
              onClick={remove}
              title={"Remove " + panel.toLowerCase()}
              aria-label={"Remove " + panel.toLowerCase()}
            >
              <Icon name="trash" />
            </button>
          )}
          {(panel === "Scene" || panel === "Region" || panel === "Regions") && <>
            <HistoryYear label="Story year" year={draft.year} change={year => change({ ...draft, year })} />
            <HistoryYear label="Scene year" year={scene.year} change={year => edit({ year })} />
            <small>Scene year overrides story year. Use 3400 BCE through 2024 CE.</small>
          </>}
          {(year || missing?.length) && (panel === "Scene" || panel === "Region" || panel === "Regions" || preview) ? <>
            {year && <strong>{formatYear(year)}</strong>}
            <HistoryCredit />
            {polities.loading ? <p role="status">Loading regions…</p> : polities.failed ?
              <button onClick={polities.retry}>Could not load regions. Retry</button> :
              missing?.length ? <p role="status">No dated shape for {missing.join(", ")}. Choose another year.</p> : null}
          </> : null}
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
            <>
              <label>
                Route label
                <input
                  placeholder="Optional · editor only"
                  value={routeLabel}
                  onChange={(e) => (editingRoute ? commitRoute(route, e.target.value) : setNewLabel(e.target.value))}
                />
              </label>
              <div className="route-style">
                <ColorPicker value={routeStyle.color} change={(color) => setStyle({ ...routeStyle, color })} />
                <div role="group" aria-label="Line style">
                  {(["solid", "dotted"] as const).map((line) => (
                    <button
                      key={line}
                      aria-pressed={routeStyle.line === line}
                      onClick={() => setStyle({ ...routeStyle, line })}
                    >
                      <span style={{ borderTopStyle: line }} />
                      {line === "solid" ? "Solid" : "Dotted"}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {picking && (
            <>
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
          {panel === "Place" && (
            <PlaceEditor
              key={selected + ":" + undoVersion}
              place={place && ids.includes(selected) ? { ...place, name: name(selected) } : undefined}
              custom={!!map.customPlaces?.some((p) => p.id === selected)}
              color={map.placeColors?.[selected] ?? "#f2d69a"}
              tint={(color) => editMap({ placeColors: { ...map.placeColors, [selected]: color } })}
              change={(patch) => {
                const next = { ...place!, ...patch };
                editMap({ customPlaces: map.customPlaces?.map((p) => (p.id === selected ? next : p)) });
                if (patch.latitude !== undefined || patch.longitude !== undefined)
                  setFocus({ kind: "center", center: [next.longitude, next.latitude], zoom: 5.5 });
              }}
              create={createPlace}
            />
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
                  placeholder="Latitude, longitude"
                  value={waypoint}
                  onChange={(e) => setWaypoint(e.target.value)}
                />
                <button aria-label="Add waypoint" title="Add waypoint">
                  <Icon name="plus" />
                </button>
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
                  <button
                    disabled={editingRoute && route.length <= 2}
                    aria-label="Remove stop"
                    onClick={() => setRoute(route.filter((_, j) => i !== j))}
                  >
                    ×
                  </button>
                </div>
              ))}
              {!editingRoute && (
                <button
                  className="primary"
                  disabled={route.length < 2}
                  onClick={() => {
                    commitRoute();
                    open("Scene", -1, false);
                  }}
                >
                  Add route
                </button>
              )}
            </>
          )}
          {panel === "Region" && (
            <>
              <RegionEditor
                key={objectIndex + ":" + undoVersion}
                dated={!!year}
                polities={polities.rows}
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
          {panel === "Places" && !ids.length && <p>Use + to add a place.</p>}
          {panel === "Routes" && !routes.length && <p>Use + to add a route.</p>}
          {panel === "Regions" && !regions.length && <p>Use + to add a region.</p>}
          {panel === "Places" && ids.length > 0 && (
            <div className="object-table place-table">
              <div>
                <span>Color</span>
                <span>Name</span>
                <span>Latitude</span>
                <span>Longitude</span>
              </div>
              {ids.map((id) => {
                const item = lookup(id);
                return (
                  <button
                    key={id}
                    aria-label={name(id)}
                    onClick={() => {
                      open("Place");
                      if (item) pick(item);
                    }}
                  >
                    <span className="object-swatch" style={{ backgroundColor: map.placeColors?.[id] ?? "#f2d69a" }} />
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
                <span>Color</span>
                <span>Label</span>
                <span>From</span>
                <span>To</span>
              </div>
              {routes.map((r, i) => (
                <button key={i} onClick={() => open("Route", i)}>
                  <span className="object-swatch" style={{ backgroundColor: styles[i].color }} />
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
                const area = areaOf(resolvePolity(r, polities.rows));
                return (
                  <button key={i} aria-label={r.name} onClick={() => open("Region", i)}>
                    <span
                      className="object-swatch"
                      style={{ backgroundColor: r.color ?? "#d8ac61" }}
                      title={r.color ?? "Ochre"}
                    />
                    <span>{r.name}</span>
                    <span className="region-data">
                      {area
                        ? area.type +
                          " · " +
                          JSON.stringify(area.type === "Polygon" ? area.coordinates[0][0] : area.coordinates[0][0][0])
                        : (r.polity ? "No dated shape" : r.shapePlaceId ?? "Label only")}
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
