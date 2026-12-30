import assert from "node:assert/strict";
import { test } from "node:test";
import { between, stripScale, viewOf, worldScale } from "./camera.ts";

const laptop = { width: 1440, height: 900, windowHeight: 900, density: 2 };
const phone = { width: 390, height: 800, windowHeight: 800, density: 3 };
/** Height of the hiker with their hat, in art pixels. */
const HIKER = 46;

test("the camera steps back on a reading page", () => {
  assert.equal(worldScale(laptop), 2);
  assert.equal(stripScale(laptop), 1.5);
});

test("an art pixel in the strip covers whole device pixels", () => {
  for (const density of [1, 1.25, 1.5, 2, 3]) {
    for (const windowHeight of [700, 1100, 1550, 2000]) {
      const screen = { ...laptop, density, windowHeight };
      const scale = stripScale(screen);
      if (scale === worldScale(screen)) continue;
      const size = scale * density;
      assert.ok(Math.abs(size - Math.round(size)) < 1e-9, `${size}`);
      assert.ok(scale < worldScale(screen));
    }
  }
});

test("the camera never sees the end of the painted world", () => {
  assert.equal(stripScale({ ...laptop, width: 1920 }), 1.5);
  assert.equal(stripScale({ ...laptop, width: 2560 }), 2);
});

test("the hiker fits into the strip", () => {
  for (const [screen, height] of [
    [laptop, 270],
    [phone, 210],
    [{ ...laptop, density: 1 }, 270],
    [{ ...laptop, windowHeight: 1075 }, 345],
    [{ ...laptop, windowHeight: 1505 }, 460],
    [{ ...laptop, windowHeight: 1935 }, 575],
  ] as const) {
    const { ground, scale } = viewOf({ ...screen, height }, true);
    // The ground is not flat: at the hiker it is up to 10 pixels higher.
    assert.ok(ground - (HIKER + 10) * scale > 0);
    assert.ok(ground < height);
  }
});

test("a view on the way starts and ends at rest", () => {
  const world = viewOf(laptop, false);
  const strip = viewOf({ ...laptop, height: 270 }, true);
  assert.deepEqual(between(world, strip, 0), world);
  assert.deepEqual(between(world, strip, 1), strip);
  assert.equal(between(world, strip, 0.5).scale, 1.75);
});
