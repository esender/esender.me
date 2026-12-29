import { PLACES, type PlaceId } from "@scene/types";

/** Distance between two places, in art pixels. */
export const GAP = 620;
/** World x of the left edge of the main strip. */
export const STRIP_LEFT = -760;
export const STRIP_WIDTH = (PLACES.length - 1) * GAP + 1520;
export const STRIP_HEIGHT = 430;
/** Average height of the ground inside the strip. */
export const BASE = 338;

/** The lake lies between the forest and the camera. */
export const LAKE_LEFT = 2 * GAP + 165;
export const LAKE_RIGHT = 2 * GAP + 490;
/** Cobbles end and grass begins here. */
export const STREET_END = 440;
/** World x of the street lamps; they also glow at night. */
export const STREET_LAMPS = [-210, -20, 40, 150, 290, 430];

/** Height of the shape that casts the ground shadows. */
export const SILHOUETTE_HEIGHT = 230;

export const placeX = (place: PlaceId) => PLACES.indexOf(place) * GAP;
export const isLake = (x: number) => x > LAKE_LEFT && x < LAKE_RIGHT;
export const isStreet = (x: number) => x < STREET_END;

/** Height of the ground at a world x: gentle waves, flat around the lake. */
export function groundAt(x: number): number {
  if (Math.abs(x - 2 * GAP - 330) < 175) return BASE;
  return BASE + Math.sin(x / 97) * 7 + Math.sin(x / 41) * 2.5;
}

/** Turns a world x into an x inside the strip. */
export const toStrip = (x: number) => Math.round(x - STRIP_LEFT);
