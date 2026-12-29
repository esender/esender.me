import assert from "node:assert/strict";
import { test } from "node:test";
import { bubbleAt, markX, NAV_BOTTOM } from "./bubble.ts";

const bubble = { width: 300, height: 100 };

test("a mark stands over the middle of its thing", () => {
  assert.equal(markX({ x: 100, width: 50 }, 1000), 125);
});

test("a mark stays on the screen when its thing is cut off", () => {
  assert.equal(markX({ x: -80, width: 100 }, 390), 24);
  assert.equal(markX({ x: 380, width: 120 }, 390), 366);
});

test("a bubble is centred above its thing", () => {
  assert.deepEqual(bubbleAt(500, 400, bubble, 1000), {
    left: 350,
    top: 282,
    tail: 150,
  });
});

test("a bubble stays on the screen, and its tail still points at the mark", () => {
  const { left, tail } = bubbleAt(366, 400, bubble, 390);
  assert.equal(left, 82);
  assert.equal(left + tail, 366);
  assert.equal(bubbleAt(24, 400, bubble, 390).left, 8);
});

test("a bubble never covers the nav", () => {
  assert.equal(bubbleAt(500, 120, bubble, 1000).top, NAV_BOTTOM);
});
