import { bakeSeason } from "@scene/bake";
import type { Season } from "@scene/types";

self.addEventListener("message", ({ data: season }: MessageEvent<Season>) => {
  const layers = bakeSeason(season);
  const transfer = Object.values(layers).flat();
  self.postMessage({ season, layers }, { transfer });
});
