import type { AtlasCoordinate, AtlasLayerVisibility, AtlasMapScene, AtlasSceneCamera, BiblicalPlace } from "./types";

export function resolveSceneVisibility(preferences: AtlasLayerVisibility, scene: AtlasMapScene | null): AtlasLayerVisibility {
  if (!scene?.hiddenLayers?.length) return preferences;
  const visibility = { ...preferences };
  for (const layer of scene.hiddenLayers) visibility[layer] = false;
  return visibility;
}

export function sceneOrientation(camera?: AtlasSceneCamera) {
  return { bearing: camera?.bearing ?? 0, pitch: camera?.pitch ?? 0 };
}

export function resolveSceneRoutes(
  routes: AtlasMapScene["routes"],
  places: readonly Pick<BiblicalPlace, "id" | "longitude" | "latitude">[],
): AtlasCoordinate[][] {
  if (!routes?.length) return [];
  const coordinates = new Map<string, AtlasCoordinate>(places.map(({ id, longitude, latitude }) => [id, [longitude, latitude]]));
  return routes.flatMap((route) => {
    const ids = "stops" in route ? route.stops : route;
    const stops = ids.map((id) => coordinates.get(id));
    if (stops.length < 2 || !stops.every((stop) => stop !== undefined)) return [];
    if (!("control" in route)) return [stops];

    const [start, end] = stops;
    const curve = Array.from({ length: 33 }, (_, index): AtlasCoordinate => {
      const t = index / 32;
      const axis = (i: 0 | 1) =>
        (1 - t) ** 2 * start[i] + 2 * (1 - t) * t * route.control[i] + t ** 2 * end[i];
      return [axis(0), axis(1)];
    });
    return [curve];
  });
}
