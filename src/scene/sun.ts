import type { Season } from "@scene/types";

interface SunDay {
  sunrise: number;
  sunset: number;
  /** Height at noon, where 1 is the summer sun. */
  peak: number;
}

/** Fixed per season, in decimal hours. A mood, not astronomy. */
export const SUN: Record<Season, SunDay> = {
  winter: { sunrise: 8.2, sunset: 16, peak: 0.6 },
  spring: { sunrise: 6.2, sunset: 19.8, peak: 0.85 },
  summer: { sunrise: 4.8, sunset: 21.5, peak: 1 },
  autumn: { sunrise: 7.4, sunset: 18, peak: 0.72 },
};

/** How far the night has run, from 0 at sunset to 1 at sunrise. */
export function nightProgress(season: Season, hour: number): number {
  const { sunrise, sunset } = SUN[season];
  const sinceSunset = hour >= sunset ? hour - sunset : hour + 24 - sunset;
  return sinceSunset / (24 - sunset + sunrise);
}

/** Height of the sun: positive by day, negative by night. */
export function elevation(season: Season, hour: number): number {
  const { sunrise, sunset, peak } = SUN[season];
  if (hour > sunrise && hour < sunset) {
    const progress = (hour - sunrise) / (sunset - sunrise);
    return Math.sin(Math.PI * progress) * peak;
  }
  return -Math.sin(Math.PI * nightProgress(season, hour));
}
