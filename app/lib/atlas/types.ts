export type ScriptureReference = { osis: string; readable: string; sort: string };

export type IdentificationDescriptionPart =
  | { kind: "text"; text: string }
  | { kind: "reference"; referenceType: "ancient" | "modern"; id: string; text: string };

export type BiblicalPlace = {
  id: string;
  name: string;
  slug: string;
  sourceName: string;
  modernName: string | null;
  firstReference: ScriptureReference | null;
  types: string[];
  primaryType: string | null;
  longitude: number;
  latitude: number;
  verseCount: number;
  identification: {
    id: string | null;
    description: IdentificationDescriptionPart[] | null;
    coordinateType: string | null;
    geometryId: string | null;
  };
};

export type PlaceDetail = {
  id: string;
  verses: ScriptureReference[];
  identification: {
    id: string;
    description: IdentificationDescriptionPart[] | null;
    voteCount: number | null;
    voteAverage: number | null;
    locationQualification: string | null;
    modernLocation: { id: string; name: string; type: string | null } | null;
    image: { url: string; originalUrl: string | null; alt: string; credit: string; creditUrl: string | null; license: string } | null;
    hasMultipleIdentifications: boolean;
  };
};

export type AtlasLayerVisibility = { minor: boolean; important: boolean; major: boolean; labels: boolean; regions: boolean };

export type AtlasCoordinate = [longitude: number, latitude: number];

export type AtlasSceneCamera = (
  | { kind: "bounds"; bounds: [AtlasCoordinate, AtlasCoordinate]; maxZoom?: number }
  | { kind: "center"; center: AtlasCoordinate; zoom: number }
) & { bearing?: number; pitch?: number };

export type Polity = {
  name: string;
  start: number;
  end: number;
  anchor: AtlasCoordinate;
  area: NonNullable<AtlasSceneRegion["area"]>;
};

export type AtlasSceneRegion = {
  polity?: string;
  unavailable?: boolean;
  name: string;
  anchor: AtlasCoordinate;
  labelSide?: "west";
  shapePlaceId?: string;
  color?: string;
  area?: { type: "Polygon"; coordinates: AtlasCoordinate[][] } | { type: "MultiPolygon"; coordinates: AtlasCoordinate[][][] };
};

export type ScenePlace = Pick<BiblicalPlace, "id" | "name" | "longitude" | "latitude">;
export type RouteStyle = { color: string; line: "solid" | "dotted" };

export type AtlasMapScene = {
  timeline?: boolean;
  customPlaces?: readonly ScenePlace[];
  placeColors?: Readonly<Record<string, string>>;
  routeStyles?: readonly RouteStyle[];
  camera: AtlasSceneCamera;
  hiddenLayers?: readonly (keyof AtlasLayerVisibility)[];
  placeIds?: readonly string[];
  placeNames?: Readonly<Record<string, string>>;
  proposedPlaceIds?: readonly string[];
  regions?: readonly AtlasSceneRegion[];
  contextPlaces?: readonly ({ placeId: string; name?: string } | { anchor: AtlasCoordinate; name: string })[];
  rivers?: readonly { placeId: string; name: string; anchor: AtlasCoordinate }[];
  // Place IDs mark stops. Coordinates only shape the line between or beside them.
  routes?: readonly (readonly (string | AtlasCoordinate)[])[];
  historicalPeriodId?: string;
};


export type StudioHit = {
  customId?: string;
  coordinate: AtlasCoordinate;
  route?: number;
  region?: number;
};
