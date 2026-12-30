import assert from "node:assert/strict";
import { test } from "node:test";
import { placeOf, stripScale, viewOf, worldScale } from "./camera.ts";

/** Height of the hiker with their hat, in art pixels. */
const HIKER = 46;
/** The ground is not flat: at the hiker it is up to 10 pixels higher. */
const WAVES = 10;
/** The nav covers the whole width of a phone down to here. */
const PHONE_NAV = 58;

/** Window, device pixels, and `--strip-height` and `--strip-soil` in base.css. */
const SCREENS = [
  [390, 800, 3, 172, 28],
  [390, 800, 2, 172, 28],
  [412, 900, 2.625, 172, 28],
  [1024, 768, 1, 160, 44],
  [1440, 900, 2, 160, 44],
  [1440, 900, 1, 160, 44],
  [1920, 1200, 1, 160, 44],
  [2560, 1440, 2, 240, 70],
  [2560, 1440, 1, 240, 70],
  [3840, 2160, 1, 320, 90],
].map(([width, height, density, strip, soil]) => ({
  screen: { width, height, density },
  strip,
  soil,
}));

test("an art pixel covers whole device pixels in the world and in the strip", () => {
  for (const { screen } of SCREENS) {
    assert.ok(Number.isInteger(worldScale(screen)));
    const size = stripScale(screen) * screen.density;
    assert.ok(Math.abs(size - Math.round(size)) < 1e-9, `${size}`);
    assert.ok(stripScale(screen) <= worldScale(screen));
  }
});

test("the hiker fits into the strip", () => {
  for (const { screen, strip, soil } of SCREENS) {
    const scale = stripScale(screen);
    const nav = screen.width < 700 ? PHONE_NAV : 0;
    const name = JSON.stringify(screen);
    assert.ok(strip - soil - (HIKER + WAVES) * scale >= nav - 1, name);
    assert.ok(soil >= WAVES * scale, name);
  }
});

test("the picture covers the stage all the way", () => {
  for (const { screen, strip, soil } of SCREENS) {
    const view = viewOf(screen);
    const { scale, left, right } = view;
    const width = (left + right + Math.ceil(screen.width / scale)) * scale;
    const height = Math.ceil(screen.height / scale) * scale;
    for (let fold = 0; fold <= 1; fold += 0.1) {
      const { x, y, zoom } = placeOf(view, fold, strip - soil);
      const bottom = screen.height + (strip - screen.height) * fold;
      assert.ok(x <= 0.001 && y <= 0.001);
      assert.ok(x + width * zoom >= screen.width - 0.001);
      assert.ok(y + height * zoom >= bottom - 0.001);
    }
  }
});
