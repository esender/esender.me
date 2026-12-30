import { bakeSeason } from "@scene/bake";
import { bitmapsOf, type Season } from "@scene/types";

self.addEventListener("message", ({ data: season }: MessageEvent<Season>) => {
  const layers = bakeSeason(season);
  self.postMessage({ season, layers }, { transfer: bitmapsOf(layers) });
});
