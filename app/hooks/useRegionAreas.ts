import { useEffect, useState } from "react";
import { z } from "zod";
import { geometry } from "../lib/studio/story";
import type { AtlasSceneRegion } from "../lib/atlas/types";

const regions = z.object({
  features: z.array(z.object({ properties: z.object({ placeId: z.string() }), geometry })),
});

// The map style and Studio reference the same atlas shapes. Keep only the ID in saved drafts.
export function useRegionAreas() {
  const [areas, setAreas] = useState(new Map<string, AtlasSceneRegion["area"]>());
  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/story-regions.geojson", { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => regions.parse(data))
      .then(({ features }) => setAreas(new Map(features.map((f) => [f.properties.placeId, f.geometry]))))
      .catch(() => {
        /* Leave the region anchor and shape ID available offline. */
      });
    return () => controller.abort();
  }, []);
  return (region: AtlasSceneRegion) => region.area ?? areas.get(region.shapePlaceId ?? "");
}
