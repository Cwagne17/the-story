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
    const stops = route.map((point) => typeof point === "string" ? coordinates.get(point) : point);
    return stops.length > 1 && stops.every((stop) => stop !== undefined) ? [stops] : [];
  });
}
