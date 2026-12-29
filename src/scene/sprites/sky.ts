import { memo, noise, paint, random, shade } from "@scene/pixels";
import type { Ramp } from "@scene/types";

const CLOUD: Ramp = ["#9cc0e0", "#c8dff0", "#eaf4fa", "#ffffff"];
const MOON: Ramp = ["#b9c0dc", "#dfe3f2", "#ffffff"];

export const CLOUD_COUNT = 6;
const clouds = memo<OffscreenCanvas>();

export const cloud = (seed: number) =>
  clouds(String(seed), () => {
    const next = random(seed * 71 + 3);
    const puffs = Array.from({ length: 9 }, (_, i) => ({
      x: 18 + i * 11 + next() * 8,
      y: 30 - Math.sin((i / 8) * 3.1) * 12 + next() * 4,
      r: 9 + next() * 9,
    }));
    return paint(130, 48, (x, y) => {
      let front = 0;
      let light = 0;
      for (const puff of puffs) {
        const depth = puff.r ** 2 - (x - puff.x) ** 2 - (y - puff.y) ** 2;
        if (depth > front) {
          front = depth;
          light = (-(x - puff.x) * 0.4 - (y - puff.y)) / puff.r;
        }
      }
      return front > 0 && y < 41
        ? shade(CLOUD, 0.55 + light * 0.45, x, y)
        : null;
    });
  });

export const moonImage = () =>
  paint(27, 27, (x, y) => {
    if (Math.hypot(x - 13, y - 13) > 13) return null;
    const crater = noise(x / 4, y / 4 + 3) > 0.62 ? 0.4 : 0;
    return shade(MOON, 0.75 - (x - 13) / 40 + (y - 13) / 60 - crater, x, y);
  });

export const sunImage = () =>
  paint(29, 29, (x, y) => (Math.hypot(x - 14, y - 14) < 14 ? "#fff3c0" : null));
