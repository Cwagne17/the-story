import { useState } from "react";
import { STORIES } from "../../lib/atlas/stories";
import type { AtlasSceneRegion } from "../../lib/atlas/types";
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
  region,
  save,
  preview,
  locate,
}: {
  region?: AtlasSceneRegion;
  save: (r: AtlasSceneRegion) => void;
  preview: (r?: AtlasSceneRegion) => void;
  locate: (region: AtlasSceneRegion) => void;
}) {
  const [form, setForm] = useState<RegionForm>(() => ({
    name: region?.name ?? "",
    id: region?.shapePlaceId ?? (region && !region.area ? "label" : ""),
    raw: region?.area ? JSON.stringify(region.area) : "",
    color: region?.color ?? colors.Ochre,
  }));
  const { name, id, raw, color } = form;
  const [error, setError] = useState("");
  function update(patch: Partial<RegionForm>, add = false) {
    const next = { ...form, ...patch };
    setForm(next);
    setError("");
    if (!next.raw && !next.id && !add) {
      preview(undefined);
      if (region) setError("Supply a valid area to replace the current one.");
      return;
    }
    try {
      const value = resolveRegion(next, region);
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
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!region) update({}, true);
      }}
    >
      <label>
        Label
        <input value={name} onChange={(e) => update({ name: e.target.value })} />
      </label>
      <label>
        Region area
        <select
          value={id}
          onChange={(e) => {
            const option = catalog.find((r) => r.shapePlaceId === e.target.value);
            update({ id: e.target.value, name: option?.name ?? name });
          }}
        >
          <option value="">Custom GeoJSON</option>
          {region && !region.shapePlaceId && !region.area && <option value="label">Label only</option>}
          {catalog.map((r) => (
            <option key={r.shapePlaceId} value={r.shapePlaceId}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      {!id && (
        <>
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
      <fieldset>
        <legend>Overlay color</legend>
        <div className="swatches">
          {Object.entries(colors).map(([title, value]) => (
            <button
              key={value}
              type="button"
              title={title}
              aria-label={title}
              aria-pressed={value === color}
              style={{ backgroundColor: value }}
              onClick={() => update({ color: value })}
            >
              {value === color ? "✓" : ""}
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      {!region && <button className="primary">Add region</button>}
    </form>
  );
}
