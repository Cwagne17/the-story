import type { AtlasCoordinate, AtlasLayerVisibility, AtlasMapScene, AtlasSceneCamera, AtlasSceneRegion, BiblicalPlace } from "./types";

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

export function regionCamera(anchor: AtlasCoordinate, area: AtlasSceneRegion["area"]): AtlasSceneCamera {
  if (!area) return { kind: "center", center: anchor, zoom: 6 };
  const polygons = area.type === "Polygon" ? [area.coordinates] : area.coordinates;
  let west = 180, south = 90, east = -180, north = -90;
  for (const polygon of polygons) {
    for (const [x, y] of polygon[0]) {
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    }
  }
  return { kind: "bounds", bounds: [[west, south], [east, north]], maxZoom: 10 };
}
