import assert from "node:assert/strict";
import { test } from "node:test";
import { stepSheet, swipeSheet } from "../../app/lib/atlas/sheet";

test("keyboard controls step through the available heights", () => {
  assert.equal(stepSheet("collapsed", 1), "expanded");
  assert.equal(stepSheet("expanded", 1), "full");
  assert.equal(stepSheet("full", 1), "full");
  assert.equal(stepSheet("full", -1), "expanded");
  assert.equal(stepSheet("expanded", -1), "collapsed");
  assert.equal(stepSheet("collapsed", -1), "collapsed");
});

test("a swipe changes one height and only dismisses from the collapsed state", () => {
  assert.equal(swipeSheet("collapsed", -39), null);
  assert.equal(swipeSheet("collapsed", 39), null);
  assert.equal(swipeSheet("collapsed", -40), "expanded");
  assert.equal(swipeSheet("expanded", -100), "full");
  assert.equal(swipeSheet("full", 65), "expanded");
  assert.equal(swipeSheet("expanded", 65), "collapsed");
  assert.equal(swipeSheet("collapsed", 40), "dismiss");
});
