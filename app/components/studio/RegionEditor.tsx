import { Button } from "../ui/Button";
import { RegionPicker } from "./RegionPicker";
import { ColorPicker } from "./ColorPicker";
import { useState } from "react";
import { STORIES } from "../../lib/atlas/stories";
import { polityColor } from "../../lib/atlas/history";
import type { AtlasSceneRegion, Polity } from "../../lib/atlas/types";
import { colors, parseArea } from "../../lib/studio/story";

const catalog = Array.from(
  new Map(
    STORIES.flatMap((s) =>
      s.scenes.flatMap(
        (scene) => scene.map.regions?.filter((r) => r.shapePlaceId).map((r) => [r.shapePlaceId!, r] as const) ?? [],
      ),
    ),
  ).values(),
);

type RegionForm = { name: string; id: string; raw: string; color: string };

function resolveRegion({ name, id, raw, color }: RegionForm, region?: AtlasSceneRegion): AtlasSceneRegion {
  const base = catalog.find((r) => r.shapePlaceId === id);
  if (base || (id === "label" && region)) return { ...(base ?? region!), name, color };
  const area = parseArea(raw);
  const ring = area.type === "Polygon" ? area.coordinates[0] : area.coordinates[0][0];
  const [x, y] = ring.slice(1).reduce(([x, y], [lon, lat]) => [x + lon, y + lat], [0, 0]);
  return { name, color, area, anchor: [x / (ring.length - 1), y / (ring.length - 1)] };
}

export function RegionEditor({
  polities,
  region,
  save,
  preview,
  locate,
}: {
  polities: Polity[];
  region?: AtlasSceneRegion;
  save: (r: AtlasSceneRegion) => void;
  preview: (r?: AtlasSceneRegion) => void;
  locate: (region: AtlasSceneRegion) => void;
}) {
  const [form, setForm] = useState<RegionForm>(() => ({
    name: region?.name ?? "",
    id: !region ? "" : region.polity ? "polity:" + region.polity : region?.shapePlaceId ?? (region.area ? "custom" : "label"),
    raw: region?.area ? JSON.stringify(region.area) : "",
    color: region?.color ?? colors.Ochre,
  }));
  const { name, id, raw, color } = form;
  const [error, setError] = useState("");
  function update(patch: Partial<RegionForm>, add = false) {
    const next = { ...form, ...patch };
    setForm(next);
    setError("");
    if (!next.id) {
      if (add) setError("Choose a region area.");
      return;
    }
    if (!next.raw && next.id === "custom" && !add) {
      preview(undefined);
      if (region) setError("Supply a valid area to replace the current one.");
      return;
    }
    try {
      const polity = next.id.startsWith("polity:") ? next.id.slice(7) : undefined;
      const row = polities.find(r => r.name === polity);
      if (polity && !row && region?.polity !== polity) {
        return setError("Choose a polity available in this year.");
      }
      const value = polity
        ? { polity, name: next.name, color: next.color, anchor: row?.anchor ?? region!.anchor }
        : resolveRegion(next, region);
      if (patch.id || patch.raw) locate(value);
      if (!next.name.trim() && (add || region)) return setError("Enter a region label.");
      if (region || add) save(value);
      else preview(value);
    } catch {
      preview(undefined);
      setError("Use a GeoJSON Polygon or MultiPolygon with closed longitude, latitude rings.");
    }
  }
  return (
    <form className="region-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!region) update({}, true);
      }}
    >
      <RegionPicker value={id} options={[
        ...polities.map(row => ({ id: "polity:" + row.name, name: row.name, group: "Cliopatria" })),
        ...(id.startsWith("polity:") && !polities.some(r => "polity:" + r.name === id)
          ? [{ id, name: id.slice(7), group: "Unavailable this year" }] : []),
        ...catalog.map(r => ({ id: r.shapePlaceId!, name: r.name, group: "Undated areas" })),
        ...(id === "label" ? [{ id, name, group: "Label only" }] : []),
        { id: "custom", name: "Custom GeoJSON", group: "Custom" },
      ]} select={option => {
        if (option.id === id) return;
        const custom = option.id === "custom";
        update({ id: option.id, name: custom ? "" : option.name, raw: "",
          color: option.id.startsWith("polity:") ? polityColor(option.name) : color });
      }} />
      {id === "custom" && (
        <>
          <label>
            Label
            <input value={name} onChange={(e) => update({ name: e.target.value })} />
          </label>
          <label>
            GeoJSON area
            <textarea
              value={raw}
              onChange={(e) => update({ raw: e.target.value })}
              placeholder="Paste Polygon or MultiPolygon"
            />
          </label>
          <input
            aria-label="Import area"
            type="file"
            accept=".geojson,.json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file)
                try {
                  update({ raw: await file.text() });
                } catch {
                  setError("Could not read area.");
                }
            }}
          />
        </>
      )}
      {id && <div className="region-color"><ColorPicker overlay value={color} change={(color) => update({ color })} /></div>}
      {error && <p role="alert">{error}</p>}
      {!region && id && <Button type="submit" variant="primary">Add region</Button>}
    </form>
  );
}
