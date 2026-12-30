import assert from "node:assert/strict";
import { test } from "node:test";
import { viewOf, worldScale } from "./camera.ts";

/** Height of the hiker with their hat, in art pixels. */
const HIKER = 46;
/** The ground is not flat: at the hiker it is up to 10 pixels higher. */
const WAVES = 10;

test("an art pixel is a whole number of CSS pixels", () => {
  for (const height of [390, 700, 900, 1074, 1075, 1504, 1505, 1935, 3000]) {
    const scale = worldScale({ width: 1440, height });
    assert.ok(Number.isInteger(scale) && scale >= 2 && scale <= 5);
  }
  assert.equal(worldScale({ width: 390, height: 2000 }), 2);
});

test("the hiker fits into the strip that a page leaves", () => {
  // Height of the window, `--strip-height` and `--soil` in base.css.
  for (const [width, height, strip, soil] of [
    [390, 800, 210, 168],
    [1440, 900, 270, 76],
    [1440, 1075, 360, 114],
    [1440, 1505, 480, 152],
    [1440, 1935, 600, 190],
  ]) {
    const { ground, scale } = viewOf({ width, height });
    const top = height - soil - strip;
    assert.ok(ground - (HIKER + WAVES) * scale > top, "hat");
    assert.ok(ground + WAVES * scale < top + strip, "feet");
  }
});
