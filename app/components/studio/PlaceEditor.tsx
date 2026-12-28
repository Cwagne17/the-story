import { Button } from "../ui/Button";
import type { ScenePlace } from "../../lib/atlas/types";
import { ColorPicker } from "./ColorPicker";

export function PlaceEditor({
  place,
  custom,
  color,
  change,
  create,
  tint,
}: {
  place?: ScenePlace;
  custom: boolean;
  color: string;
  change: (patch: Partial<Omit<ScenePlace, "id">>) => void;
  create: (name: string, longitude: number, latitude: number) => void;
  tint: (color: string) => void;
}) {
  const locked = !!place && !custom;
  return (
    <form
      className="place-edit"
      onSubmit={(e) => {
        e.preventDefault();
        if (place) return;
        const data = new FormData(e.currentTarget);
        create(
          String(data.get("name")).trim() || "Custom place",
          Number(data.get("longitude")),
          Number(data.get("latitude")),
        );
      }}
    >
      {!place && <h3>Custom place</h3>}
      <label>
        Label
        <input
          name="name"
          defaultValue={place?.name}
          readOnly={locked}
          placeholder="Custom place"
          onChange={(e) => {
            if (custom) change({ name: e.target.value });
          }}
        />
      </label>
      <div className="studio-pair">
        {(["latitude", "longitude"] as const).map((key) => {
          const limit = key === "latitude" ? 90 : 180;
          return (
            <label key={key}>
              {key === "latitude" ? "Latitude" : "Longitude"}
              <input
                name={key}
                type="number"
                required
                min={-limit}
                max={limit}
                step="any"
                defaultValue={place?.[key]}
                readOnly={locked}
                onChange={(e) => {
                  if (custom && e.target.validity.valid) change({ [key]: e.target.valueAsNumber });
                }}
                onBlur={(e) => {
                  if (custom && place && !e.target.validity.valid) e.target.value = String(place[key]);
                }}
              />
            </label>
          );
        })}
      </div>
      {place ? (
        <ColorPicker value={color} change={tint} />
      ) : (
        <>
          <small>Tap the map or enter coordinates.</small>
          <Button type="submit" variant="primary">Add place</Button>
        </>
      )}
    </form>
  );
}
