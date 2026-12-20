"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WritingPanel } from "./WritingPanel";
import { useStoryFile } from "../../hooks/useStoryFile";
import { DEFAULT_LAYER_VISIBILITY } from "../../lib/atlas/constants";
import { StudioHeader } from "./StudioHeader";
import type { AtlasCoordinate, AtlasMapScene, AtlasSceneCamera, BiblicalPlace, StudioHit } from "../../lib/atlas/types";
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
  const [route, setRoute] = useState<(string | AtlasCoordinate)[]>([]);
  const [reset, setReset] = useState(0);

  const camera = useRef<(() => AtlasSceneCamera) | null>(null);
  const panels = useRef<HTMLDivElement>(null);
  const empty = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const routes = map.routes ?? [];
  const regions = map.regions ?? [];
  const ids = map.placeIds ?? [];
  const preview = panel === "Preview";
  const picking = panel === "Place" || panel === "Route";
  const display = picking
    ? {
        ...map,
        hiddenLayers: [],
        routes:
          panel === "Route"
            ? [...(map.routes ?? []).filter((_, i) => i !== objectIndex), ...(route.length > 1 ? [route] : [])]
            : map.routes,
      }
    : map;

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
  function open(panel: Panel, i = -1) {
    setCollapsed(false);
    setMenu(null);
    setPanel(panel);
    setObjectIndex(i);
    setWaypoint("");
    setQuery("");
    setSelected("");
    if (panel === "Route") setRoute([...(routes[i] ?? [])]);
    if (mobile && panel && reading) setReading(false);
  }
  function go(s: Scene) {
    setSceneId(s.id);
    open(preview ? "Preview" : "Scene");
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
  function attach(value: string) {
    const parsed = parseReference(value);
    if (!parsed || value.length > 120) return setNotice("Enter a valid passage.");
    const reference = formatReference(parsed);
    if (!scene.references.includes(reference)) edit({ references: [...scene.references, reference] });
    setNotice("Attached " + reference);
  }
  function pick(p: BiblicalPlace) {
    if (panel === "Route") {
      setRoute([...route, p.id]);
      setQuery("");
      return;
    }
    setSelected(p.id);
    setQuery("");
  }
  function tap(place: BiblicalPlace | null, hit: StudioHit) {
    setMenu(null);
    if (preview || (mobile && reading)) return;
    if (panel === "Route") {
      if (place) pick(place);
      else setRoute([...route, hit.coordinate]);
    } else if (place && (ids.includes(place.id) || panel === "Place")) {
      open("Place");
      pick(place);
    } else if (hit.route !== undefined) open("Route", hit.route);
    else if (hit.region !== undefined && hit.region >= 0) open("Region", hit.region);
  }
  function removePlace(id: string) {
    if (
      routes.some((r) => r.includes(id)) &&
      !confirm("Removing this place also removes every route using it. Continue?")
    )
      return;
    editMap({
      placeIds: ids.filter((v) => v !== id),
      routes: routes.filter((r) => !r.includes(id)),
      proposedPlaceIds: map.proposedPlaceIds?.filter((v) => v !== id),
    });
    open("Scene");
  }
  const remove =
    panel === "Place" && ids.includes(selected)
      ? () => removePlace(selected)
      : panel === "Route" && routes[objectIndex]
        ? () => {
            editMap({ routes: routes.filter((_, i) => i !== objectIndex) });
            open("Scene");
          }
        : panel === "Region" && regions[objectIndex]
          ? () => {
              editMap({ regions: regions.filter((_, i) => i !== objectIndex) });
              open("Scene");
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
        captureRef={camera}
        editing={!preview}
      />
      <StudioHeader
        input={input}
        file={file}
        preview={preview}
        expanded={menu === "file"}
        toggle={() => pop("file")}
        dismiss={() => setMenu(null)}
        leave={leave}
        onLoad={() => {
          setSceneId("");
          open("Scene");
          setReset((n) => n + 1);
        }}
        onPreview={() => {
          open(preview ? "Scene" : "Preview");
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
                    {i + 1}. {s.chapter && s.chapter + " · "}
                    {titleOf(s, i)}
                  </button>
                ))}
                {!preview && (
                  <>
                    <button onClick={() => insert()}>New scene</button>
                    <button onClick={() => insert(true)}>Duplicate scene</button>
                    {[-1, 1].map((d) => (
                      <button
                        key={d}
                        disabled={!draft.scenes[index + d]}
                        onClick={() => change({ ...draft, scenes: move(draft.scenes, index, index + d) })}
                      >
                        {d < 0 ? "Move earlier" : "Move later"}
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
          <form
            className="lookup"
            onSubmit={(e) => {
              e.preventDefault();
              read(address);
            }}
          >
            <input aria-label="Bible passage" value={address} onChange={(e) => setAddress(e.target.value)} />
            <button>Read</button>
          </form>
          {reading !== null ? (
            <ScriptureReader
              key={passage}
              value={passage}
              fromPlace={false}
              mobile={false}
              onClose={closeBible}
              onAttach={preview ? undefined : attach}
              onFind={
                preview
                  ? undefined
                  : (text) => {
                      open("Place");
                      setQuery(text);
                    }
              }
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
                {" "}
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
                {panel === "Scene" ? (
                  <h2>Notes</h2>
                ) : (
                  <button onClick={() => open("Scene")} aria-label="Back to notes" title="Back to notes">
                    <Icon name="back" />
                  </button>
                )}
                {panel !== "Scene" && <h2>{panel}</h2>}
                {remove && (
                  <button
                    title={"Remove " + panel.toLowerCase()}
                    aria-label={"Remove " + panel.toLowerCase()}
                    onClick={remove}
                  >
                    <Icon name="trash" />
                  </button>
                )}
                {(["Places", "Routes", "Regions"] as const).map((kind) => (
                  <button
                    key={kind}
                    title={kind}
                    aria-label={kind}
                    aria-pressed={panel === kind}
                    onClick={() => open(kind)}
                  >
                    <Icon name={kind === "Places" ? "places" : kind === "Routes" ? "routes" : "regions"} />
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
              attach={attach}
              read={read}
              address={address}
              setAddress={setAddress}
            />
          )}
          {picking && (
            <>
              <p>
                {panel === "Route"
                  ? "Choose stops or tap empty map locations for waypoints."
                  : "Select a map pin or search for a place."}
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
              {ids.includes(place.id) ? (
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
              ) : (
                <button
                  className="primary"
                  onClick={() => {
                    editMap({ placeIds: [...ids, place.id] });
                    setNotice("Place added");
                  }}
                >
                  Add place
                </button>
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
                  editMap({
                    routes:
                      objectIndex < 0 ? [...routes, route] : routes.map((r, i) => (i === objectIndex ? route : r)),
                    placeIds: [...new Set([...ids, ...route.filter((p) => typeof p === "string")])],
                  });
                  open("Scene");
                }}
              >
                {objectIndex < 0 ? "Add route" : "Update route"}
              </button>
            </>
          )}
          {panel === "Region" && (
            <>
              <RegionEditor
                key={objectIndex}
                region={regions[objectIndex]}
                save={(region) => {
                  editMap({
                    regions:
                      objectIndex < 0 ? [...regions, region] : regions.map((r, i) => (i === objectIndex ? region : r)),
                  });
                  open("Scene");
                }}
              />
            </>
          )}
          {panel === "Scene" && map.camera && (
            <button onClick={() => setReset((n) => n + 1)}>Restore scene camera</button>
          )}
          {panel === "Places" && !ids.length && <p>Use + to add a place.</p>}
          {panel === "Routes" && !routes.length && <p>Use + to add a route.</p>}
          {panel === "Regions" && !regions.length && <p>Use + to add a region.</p>}
          {panel === "Places" &&
            ids.map((id) => (
              <button
                className="result"
                key={id}
                onClick={() => {
                  open("Place");
                  setSelected(id);
                }}
              >
                Place · {name(id)}
              </button>
            ))}
          {panel === "Routes" &&
            routes.map((r, i) => (
              <button className="result" key={i} onClick={() => open("Route", i)}>
                Route {i + 1} · {stopName(r[0])} → {stopName(r.at(-1)!)}
              </button>
            ))}
          {panel === "Regions" &&
            regions.map((r, i) => (
              <button className="result" key={i} onClick={() => open("Region", i)}>
                Region · {r.name}
              </button>
            ))}
        </Drawer>
      </div>
    </main>
  );
}
