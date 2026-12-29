export const SEASONS = ["winter", "spring", "summer", "autumn"] as const;
export type Season = (typeof SEASONS)[number];

/** Places from left to right, in walking order. */
export const PLACES = ["city", "workshop", "forest", "lake", "cabin"] as const;
export type PlaceId = (typeof PLACES)[number];

/** Colours from dark to light. */
export type Ramp = readonly string[];

/** One season, baked once in full daylight with every window lit. */
export interface Layers {
  main: ImageBitmap;
  far: ImageBitmap;
  hills: ImageBitmap;
  /** The main layer as a flat dark shape, for ground shadows. */
  silhouette: ImageBitmap;
  /** Lit window pixels, in three groups that switch at different times. */
  glowing: ImageBitmap[];
  /** The same pixels as daytime glass. */
  glass: ImageBitmap[];
}
