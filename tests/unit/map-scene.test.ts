import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_LAYER_VISIBILITY } from "../../app/lib/atlas/constants";
import { regionCamera, resolveSceneRoutes, resolveSceneVisibility, sceneOrientation } from "../../app/lib/atlas/mapScene";
import { buildSceneFeatures } from "../../app/lib/atlas/sceneLayers";
import { STORIES } from "../../app/lib/atlas/stories";
import type { AtlasMapScene } from "../../app/lib/atlas/types";

const timelineScene: AtlasMapScene = {
  camera: { kind: "bounds", bounds: [[30.5, 24.8], [45, 37.5]] },
  historicalPeriodId: "late-seventh-century-bc",
  hiddenLayers: ["minor"],
  regions: [{ name: "Assyrian heartland", anchor: [43, 35.6], shapePlaceId: "a3d1321" }],
};

const passageScene: AtlasMapScene = {
  camera: { kind: "center", center: [35.22, 31.77], zoom: 8, pitch: 20, bearing: 15 },
  placeIds: ["a15257a"],
};

test("stories, a historical period, and a passage use the same scene contract", () => {
  const storyScene = STORIES[1].scenes[0].map;
  const preferences = { ...DEFAULT_LAYER_VISIBILITY, labels: false };
  const original = { ...preferences };
  for (const scene of [storyScene, timelineScene, passageScene]) {
    const copy = JSON.parse(JSON.stringify(scene)) as AtlasMapScene;
    assert.deepEqual(copy, scene);
    assert.equal(resolveSceneVisibility(preferences, copy).labels, false);
  }
  assert.deepEqual(resolveSceneVisibility(preferences, storyScene), {
    ...preferences, minor: false, important: false, major: false,
  });
  assert.deepEqual(resolveSceneVisibility(preferences, timelineScene), { ...preferences, minor: false });
  assert.deepEqual(resolveSceneVisibility(preferences, passageScene), original);
  assert.deepEqual(resolveSceneVisibility(preferences, null), original);
  assert.deepEqual(preferences, original);
  assert.deepEqual(sceneOrientation(passageScene.camera), { bearing: 15, pitch: 20 });
  assert.deepEqual(sceneOrientation(timelineScene.camera), { bearing: 0, pitch: 0 });
  assert.deepEqual(sceneOrientation(), { bearing: 0, pitch: 0 });
  assert.equal(buildSceneFeatures(storyScene, []).features.length, 3);
  assert.deepEqual(buildSceneFeatures(timelineScene, []).features, [{
    type: "Feature", geometry: { type: "Point", coordinates: [43, 35.6] },
    properties: { name: "Assyrian heartland", west: false },
  }]);
  assert.deepEqual(buildSceneFeatures(passageScene, []).features, []);
});

test("resolves complete schematic routes in stop order and skips incomplete segments", () => {
  const places = [
    { id: "a", longitude: 35, latitude: 32 },
    { id: "b", longitude: 36, latitude: 33 },
    { id: "c", longitude: 34, latitude: 31 },
  ];
  assert.deepEqual(resolveSceneRoutes(undefined, places), []);
  assert.deepEqual(resolveSceneRoutes([["a", "missing", "c"], ["a"], ["b", "a", "b"], ["a", "c"]], places), [
    [[36, 33], [35, 32], [36, 33]],
    [[35, 32], [34, 31]],
  ]);
});

test("the birth study keeps nearby landmarks separate from the family’s journeys", () => {
  const study = STORIES.find(({ id }) => id === "jesus-birth");
  assert.ok(study);
  assert.equal(study.scenes[0].passage, "Luke 2:1–21");
  assert.equal(study.scenes.length, 1);
  const { map } = study.scenes[0];
  const data = JSON.parse(readFileSync("public/data/biblical-places.geojson", "utf8"));
  const places = data.features.map(({ properties }: { properties: { id: string; name: string; longitude: number; latitude: number } }) => properties);
  const { features } = buildSceneFeatures(map, places);
  const labels = features.flatMap(({ properties }) => "name" in properties ? [properties.name] : []);
  assert.deepEqual(labels.sort(), [
    "Alexandria", "Beersheba", "Caesarea", "Daphnae", "Gaza",
    "Memphis", "Nabatea", "Nile", "Palestine", "Petra",
  ]);
  const [birth, temple, passover, flight, returnNorth] = resolveSceneRoutes(map.routes, places);
  const [nazareth, bethlehem] = birth;
  assert.equal(birth.length, 2);
  assert.deepEqual(temple, [bethlehem, passover[0]]);
  assert.deepEqual(passover.at(-1), nazareth);
  assert.deepEqual(flight[0], bethlehem);
  assert.deepEqual(flight.at(-1), [31.3075, 30.129444]);
  // Both directions share the Sinai line up to the junction near Gaza.
  assert.deepEqual(flight[1], returnNorth[0]);
  assert.deepEqual(returnNorth[0], [34.52, 31.47]);
  assert.ok(returnNorth.some(([lon, lat]) => Math.abs(lon - 34.89) < 0.06 && Math.abs(lat - 32.5) < 0.06));
  assert.ok(returnNorth.every(([lon, lat]) => lat > 32.5 || lon < 35));
  assert.deepEqual(returnNorth.at(-1), nazareth);
});

test("region preview fits every polygon and falls back to a label anchor", () => {
  const area = regionCamera([35, 32], {
    type: "MultiPolygon",
    coordinates: [
      [[[35, 32], [36, 31], [35, 33], [35, 32]]],
      [[[37, 34], [39, 35], [37, 36], [37, 34]]],
    ],
  });
  assert.deepEqual(area, { kind: "bounds", bounds: [[35, 31], [39, 36]], maxZoom: 10 });
  assert.deepEqual(regionCamera([35, 32], undefined), { kind: "center", center: [35, 32], zoom: 6 });
});

test("custom places supply styled pins and route coordinates", () => {
  const { features } = buildSceneFeatures({
    ...passageScene,
    customPlaces: [{ id: "custom-camp", name: "Camp", longitude: 35, latitude: 32 }],
    placeColors: { "custom-camp": "#da8e98" },
    routes: [["custom-camp", [36,33]]],
    routeStyles: [{ line: "solid", color: "#60bab0" }],
  }, []);
  assert.deepEqual(features[0].properties, { customId: "custom-camp", name: "Camp", color: "#da8e98" });
  assert.deepEqual(features[1].geometry, { type: "LineString", coordinates: [[35,32],[36,33]] });
  assert.deepEqual(features[1].properties, { routeIndex: 0, line: "solid", color: "#60bab0" });
});
