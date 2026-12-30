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
  windows: Windows;
}

/** The windows of the main layer, cut out of it and packed together. */
export interface Windows {
  /** Every cell twice: lit, and as daytime glass. */
  atlas: ImageBitmap;
  /** Where each cell belongs; the three groups switch at different times. */
  cells: { x: number; y: number; group: number }[];
}

/** Every bitmap of a season, to hand them over or to free them. */
export const bitmapsOf = ({ windows, ...layers }: Layers): ImageBitmap[] => [
  ...Object.values(layers),
  windows.atlas,
];
