import assert from "node:assert/strict";
import test from "node:test";
import { STORIES } from "../../app/lib/atlas/stories";
import { blankStory, copyStory, parseArea, storySchema } from "../../app/lib/studio/story";

test("every catalog story round-trips with camera, segments, sources and references intact", () => {
  for (const story of STORIES) {
    const draft = storySchema.parse(JSON.parse(JSON.stringify(copyStory(story))));
    story.scenes.forEach((original, i) => {
      const scene = draft.scenes[i];
      assert.deepEqual(scene.map, original.map);
      assert.deepEqual(scene.references, [original.passage, ...(original.relatedPassages ?? [])]);
      assert.ok(scene.body.includes(original.mapNote));
      for (const source of original.sources) assert.ok(scene.body.includes(source.url));
    });
  }
});

test("Studio rejects invalid versions, cameras, passages and open or degenerate polygons", () => {
  const story = blankStory();
  assert.throws(() => storySchema.parse({ ...story, version: 2 }));
  assert.throws(() => storySchema.parse({ ...story, scenes: [] }));
  story.scenes[0].references = ["Unrecognized 4"];
  assert.throws(() => storySchema.parse(story));
  story.scenes[0].references = [];
  story.scenes[0].map.camera = { kind: "center", center: [0, 181], zoom: 3 };
  assert.throws(() => storySchema.parse(story));
  const area = (points: number[][]) =>
    JSON.stringify({ type: "Feature", geometry: { type: "Polygon", coordinates: [points] } });
  assert.throws(() =>
    parseArea(
      area([
        [1, 1],
        [2, 2],
        [3, 3],
        [1, 1],
      ]),
    ),
  );
  assert.throws(() =>
    parseArea(
      area([
        [1, 1],
        [2, 2],
        [3, 4],
        [1, 2],
      ]),
    ),
  );
  assert.equal(
    parseArea(
      area([
        [1, 1],
        [2, 2],
        [3, 4],
        [1, 1],
      ]),
    ).type,
    "Polygon",
  );
});
