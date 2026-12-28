import { Button } from "../ui/Button";
import { SearchField } from "../ui/SearchField";
import type { ScenePlace } from "../../lib/atlas/types";

export function PlaceSearch({ places, query, change, pick }: {
  places: readonly ScenePlace[];
  query: string;
  change: (query: string) => void;
  pick: (place: ScenePlace) => void;
}) {
  const term = query.trim().toLowerCase();
  const matches = term ? places.filter(p => p.name.toLowerCase().includes(term)).slice(0, 12) : [];
  return <>
    <SearchField aria-label="Find a place" placeholder="Find a place…" value={query} onQuery={change} />
    {matches.map(p => (
      <Button variant="result" key={p.id} onClick={() => pick(p)}>
        {p.name} · {p.latitude.toFixed(2)}, {p.longitude.toFixed(2)}
      </Button>
    ))}
  </>;
}
