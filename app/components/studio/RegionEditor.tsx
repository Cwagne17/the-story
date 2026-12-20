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

export function RegionEditor({ region, save }: { region?: AtlasSceneRegion; save: (r: AtlasSceneRegion) => void }) {
  const [name, setName] = useState(region?.name ?? "");
  const [id, setId] = useState(region?.shapePlaceId ?? (region && !region.area ? "label" : ""));
  const [raw, setRaw] = useState(region?.area ? JSON.stringify(region.area) : "");
  const [color, setColor] = useState<string>(region?.color ?? colors.Ochre);
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setError("Enter a region label.");
        const base = catalog.find((r) => r.shapePlaceId === id);
        if (base || (id === "label" && region)) return save({ ...(base ?? region!), color, name });
        try {
          const area = parseArea(raw);
          const ring = area.type === "Polygon" ? area.coordinates[0] : area.coordinates[0][0];
          const [x, y] = ring.slice(1).reduce(([x, y], [lon, lat]) => [x + lon, y + lat], [0, 0]);
          save({ name, color, area, anchor: [x / (ring.length - 1), y / (ring.length - 1)] });
        } catch {
          setError("Use a GeoJSON Polygon or MultiPolygon with closed longitude, latitude rings.");
        }
      }}
    >
      <label>
        Label
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Region area
        <select
          value={id}
          onChange={(e) => {
            setId(e.target.value);
            const option = catalog.find((r) => r.shapePlaceId === e.target.value);
            if (option) setName(option.name);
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
              onChange={(e) => setRaw(e.target.value)}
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
                  setRaw(await file.text());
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
              onClick={() => setColor(value)}
            >
              {value === color ? "✓" : ""}
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <button className="primary">{region ? "Update region" : "Add region"}</button>
    </form>
  );
}
