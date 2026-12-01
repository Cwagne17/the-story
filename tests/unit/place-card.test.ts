import assert from "node:assert/strict";
import test from "node:test";
import { positionPlaceCard } from "../../app/lib/atlas/placeCard";

const map = { width: 896, height: 900 };
const card = { width: 320, height: 240 };

test("anchors beside a pin and switches sides near the reading drawer", () => {
  assert.deepEqual(positionPlaceCard({ x: 320, y: 365 }, map, card), { x: 338, y: 341 });
  assert.deepEqual(positionPlaceCard({ x: 760, y: 365 }, map, card), { x: 422, y: 341 });
});

test("keeps the card clear of the header and bottom of the map", () => {
  assert.equal(positionPlaceCard({ x: 320, y: 43 }, map, card).y, 76);
  assert.equal(positionPlaceCard({ x: 320, y: 860 }, map, card).y, 644);
});

test("places the card below or above a pin when neither side has room", () => {
  const narrow = { width: 400, height: 600 };
  assert.deepEqual(positionPlaceCard({ x: 200, y: 175 }, narrow, card), { x: 40, y: 193 });
  assert.deepEqual(positionPlaceCard({ x: 200, y: 500 }, narrow, card), { x: 40, y: 242 });
});
