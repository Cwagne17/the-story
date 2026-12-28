import assert from "node:assert/strict";
import test from "node:test";
import { formatYear, fromIndex, politiesAt, resolvePolity, yearIndex } from "../../app/lib/atlas/history";
import { buildSceneFeatures } from "../../app/lib/atlas/sceneLayers";
import type { Polity } from "../../app/lib/atlas/types";
import { blankStory, storySchema } from "../../app/lib/studio/story";

test("the historical time scale crosses directly from 1 BCE to 1 CE", () => {
  assert.equal(formatYear(fromIndex(yearIndex(-1) + 1)), "1 CE");
  assert.equal(formatYear(fromIndex(yearIndex(1) - 1)), "1 BCE");
  for (const year of [-3400, -1, 1, 2024]) assert.equal(fromIndex(yearIndex(year)), year);
  for (const year of [-3401, 0, 2025, 1.5]) {
    assert.equal(storySchema.safeParse({ ...blankStory(), year }).success, false);
  }
});

test("dated references use inclusive intervals, keep labels and disappear in gaps", () => {
  const rows: Polity[] = [-750, -700].map(start => ({
    start, end: start + 49, name: "Example", anchor: [0, 0],
    area: { type: "Polygon", coordinates: [[[0,0], [1,0], [0,-start/100], [0,0]]] },
  }));
  const draft = blankStory();

  draft.scenes[0].year = -701;
  draft.scenes[0].map.regions = [{ polity: "Example", name: "Custom label", anchor: [1, 2] }];
  const migrated = storySchema.parse({ ...draft, year: -750, scenes: [...draft.scenes, blankStory().scenes[0]] });
  assert.equal("year" in migrated, false);
  assert.deepEqual(migrated.scenes.map(s => s.year), [-701, -750]);
  const scene = migrated.scenes[0];
  const saved = scene.map.regions![0];
  assert.equal(saved.area, undefined);
  assert.equal(resolvePolity(saved, politiesAt(rows, scene.year!)).area, rows[0].area);
  assert.equal(resolvePolity(saved, politiesAt(rows, -700)).area, rows[1].area);
  const missing = resolvePolity(saved, politiesAt(rows, -650));
  assert.deepEqual(buildSceneFeatures({ ...scene.map, regions: [missing] }, []).features, []);
  assert.equal(saved.name, "Custom label");
});
