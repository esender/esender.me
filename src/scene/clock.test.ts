import assert from "node:assert/strict";
import { test } from "node:test";
import { berlinHour, berlinSeason, formatHour } from "./clock.ts";
import { elevation, SUN } from "./sun.ts";
import { SEASONS } from "./types.ts";

test("berlinHour follows summer and winter time", () => {
  assert.equal(berlinHour(new Date("2026-01-15T12:30:00Z")), 13.5);
  assert.equal(berlinHour(new Date("2026-07-15T12:30:00Z")), 14.5);
  assert.equal(berlinHour(new Date("2026-01-15T23:00:00Z")), 0);
});

test("berlinSeason changes on the first of the month in Berlin", () => {
  assert.equal(berlinSeason(new Date("2026-02-28T22:59:00Z")), "winter");
  assert.equal(berlinSeason(new Date("2026-02-28T23:00:00Z")), "spring");
  assert.equal(berlinSeason(new Date("2026-06-01T12:00:00Z")), "summer");
  assert.equal(berlinSeason(new Date("2026-09-01T12:00:00Z")), "autumn");
  assert.equal(berlinSeason(new Date("2026-12-01T12:00:00Z")), "winter");
});

test("formatHour pads and wraps at midnight", () => {
  assert.equal(formatHour(9.05), "09:03");
  assert.equal(formatHour(23.999), "00:00");
});

test("elevation is zero at the horizon, highest at noon, lowest at night", () => {
  for (const season of SEASONS) {
    const { sunrise, sunset, peak } = SUN[season];
    const noon = (sunrise + sunset) / 2;
    assert.ok(Math.abs(elevation(season, sunrise)) < 1e-9);
    assert.ok(Math.abs(elevation(season, sunset)) < 1e-9);
    assert.ok(Math.abs(elevation(season, noon) - peak) < 1e-9);
    assert.ok(Math.abs(elevation(season, (noon + 12) % 24) + 1) < 1e-9);
    assert.ok(elevation(season, 0) < 0);
  }
});
