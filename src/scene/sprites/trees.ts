import { PINE, SEASON_PALETTE, WOOD } from "@scene/palettes";
import {
  contextOf,
  createCanvas,
  hash,
  memo,
  noise,
  paint,
  random,
  shade,
} from "@scene/pixels";
import type { Ramp, Season } from "@scene/types";

const once = memo<OffscreenCanvas>();

/** A round tree: eleven overlapping balls of leaves, lit from the top left. */
function leafTree(w: number, h: number, leaf: Ramp, seed: number) {
  const next = random(seed * 97 + 5);
  const crownY = h * 0.38;
  const balls = Array.from({ length: 11 }, () => {
    const angle = next() * 6.28;
    const distance = Math.sqrt(next());
    return {
      x: w / 2 + Math.cos(angle) * distance * w * 0.27,
      y: crownY + Math.sin(angle) * distance * h * 0.2,
      r: w * (0.14 + next() * 0.1),
    };
  });

  return paint(w, h, (x, y) => {
    let front = -1;
    let normal: Rgb3 | null = null;
    for (const ball of balls) {
      const r = ball.r + (hash(x, y) - 0.5) * 2.4;
      const dx = x - ball.x;
      const dy = y - ball.y;
      const depth = r * r - dx * dx - dy * dy;
      if (depth <= 0) continue;
      const z = Math.sqrt(depth) - (ball.y - crownY) * 0.3;
      if (z > front) {
        front = z;
        normal = [dx / ball.r, dy / ball.r, Math.sqrt(depth) / ball.r];
      }
    }
    if (normal) {
      const light =
        0.36 - normal[0] * 0.3 - normal[1] * 0.42 + normal[2] * 0.12;
      const shadow = ((y - crownY) / h) * 0.7;
      const clumps = (noise(x / 2.2, y / 2.2 + seed) - 0.5) * 0.55;
      return shade(leaf, light - shadow + clumps, x, y);
    }
    const trunk = Math.max(1, w * 0.045) + (y > h - 3 ? 1.5 : 0);
    const fromTrunk = Math.abs(x - w / 2 - Math.sin(y / 9 + seed) * 1.2);
    if (y > h * 0.5 && fromTrunk < trunk) return WOOD[x < w / 2 ? 2 : 1];
    return null;
  });
}
type Rgb3 = [number, number, number];

/** A winter tree: branches that split until they are short, snow on top. */
function bareTree(w: number, h: number, seed: number) {
  const canvas = createCanvas(w, h);
  const ctx = contextOf(canvas);
  const next = random(seed * 53 + 9);

  const branch = (
    startX: number,
    startY: number,
    angle: number,
    length: number,
    thickness: number
  ) => {
    let x = startX;
    let y = startY;
    for (let i = 0; i < length; i++) {
      x += Math.cos(angle);
      y += Math.sin(angle);
      const size = Math.max(1, Math.round(thickness));
      ctx.fillStyle = WOOD[1];
      ctx.fillRect(Math.round(x), Math.round(y), size, size);
      if (size > 1) {
        ctx.fillStyle = WOOD[2];
        ctx.fillRect(Math.round(x), Math.round(y), 1, size);
      }
      if (Math.abs(Math.cos(angle)) > 0.35) {
        ctx.fillStyle = "#f4f8fd";
        ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 1);
      }
    }
    if (length <= 4) return;
    const count = length > 9 ? 3 : 2;
    for (let k = 0; k < count; k++) {
      const spread = (k - (count - 1) / 2) * (0.75 + next() * 0.3);
      const turned = angle + spread + (next() - 0.5) * 0.3;
      branch(x, y, turned, length * (0.62 + next() * 0.14), thickness * 0.6);
    }
  };

  branch(w / 2, h, -Math.PI / 2, h * 0.36, Math.max(2, w * 0.08));
  return canvas;
}

function pineTree(h: number, snowy: boolean, seed: number) {
  const w = Math.round(h * 0.52) | 1;
  const middle = w >> 1;
  const tier = Math.max(4, Math.round(h / 9));

  return paint(w, h, (x, y) => {
    const fromMiddle = Math.abs(x - middle);
    const inTier = y % tier;
    if (y >= h - 4) {
      if (fromMiddle >= Math.max(1, h / 28)) return null;
      return WOOD[x < middle ? 2 : 1];
    }
    const edge =
      (y / (h - 4)) * middle * 0.78 +
      (inTier / tier) * middle * 0.3 +
      (hash(x, y + seed * 7) - 0.4) * 1.6;
    if (fromMiddle > edge) return null;
    if (snowy && inTier < tier * 0.42 && hash(x + seed, y) > 0.22) {
      return x < middle + 1 ? "#ffffff" : "#c3d3ea";
    }
    const light = 0.62 - ((x - middle) / middle) * 0.36 - (inTier / tier) * 0.3;
    return shade(PINE, light + (hash(x >> 1, y + seed) - 0.5) * 0.4, x, y);
  });
}

export const treeFor = (season: Season, size: number, seed: number) =>
  once(`tree ${season} ${size} ${seed}`, () => {
    const h = Math.round(size * 1.15);
    const seasonal = SEASON_PALETTE[season].leaf;
    if (!seasonal) return bareTree(size, h, seed);
    // Every fourth tree stays green, so that spring and autumn look mixed.
    const summer = SEASON_PALETTE.summer.leaf;
    const leaf = seed % 4 === 3 && summer ? summer : seasonal;
    return leafTree(size, h, leaf, seed);
  });

export const pineFor = (season: Season, h: number, seed: number) => {
  const snowy = season === "winter";
  return once(`pine ${snowy} ${h} ${seed}`, () => pineTree(h, snowy, seed));
};
