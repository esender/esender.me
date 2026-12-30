import { DAY_SKY, SEASON_PALETTE } from "@scene/palettes";
import {
  clamp,
  contextOf,
  createCanvas,
  hash,
  memo,
  noise,
  paint,
  roughNoise,
  shade,
  threshold,
} from "@scene/pixels";
import type { Ramp, Season } from "@scene/types";
import { pineFor, treeFor } from "./trees";

export const skyImage = (w: number, h: number, sky: Ramp) =>
  paint(w, h, (x, y) => shade(sky, y / h, x, y));

function ridgeAt(x: number, seed: number): number {
  const large = 1 - Math.abs(noise(x / 88, seed) * 2 - 1);
  const small = 1 - Math.abs(noise(x / 34, seed + 9) * 2 - 1);
  return large * 0.68 + small * 0.24 + noise(x / 7, seed + 3) * 0.08;
}

const SNOW: Ramp = ["#9db0d4", "#c9d6ea", "#ffffff"];

export function mountains(
  w: number,
  h: number,
  height: number,
  season: Season,
  seed: number
) {
  const { rock, snowLine } = SEASON_PALETTE[season];
  const tops = Array.from(
    { length: w },
    (_, x) => h - 20 - ridgeAt(x, seed) * height
  );

  return paint(w, h, (x, y) => {
    const depth = y - tops[x];
    if (depth < 0) return null;
    // Bend the noise sideways, so that the rock looks folded.
    const bent = x + (noise(x / 13, y / 21) - 0.5) * 26;
    const here = roughNoise(bent / 21, y / 34 + seed);
    const lit = roughNoise((bent + 5) / 21, (y - 2) / 34 + seed);
    const light = 0.46 + (lit - here) * 3.1;

    const edge = snowLine * (1 + (noise(x / 6, 4) - 0.5) * 1.1);
    const altitude = (h - 20 - height * 0.36 - tops[x]) / (height * 0.32);
    const snow = edge * clamp(altitude, 0, 1.4) + (light - 0.4) * 9;
    return depth < snow
      ? shade(SNOW, light + 0.18, x, y)
      : shade(rock, light - (depth / h) * 0.18, x, y);
  });
}

/** The mountains on the horizon, fading into the sky at the bottom. */
export function farMountains(season: Season) {
  const canvas = mountains(1600, 260, 210, season, 11);
  const ctx = contextOf(canvas);
  const sky = DAY_SKY[season];
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = `${sky[2]}55`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const mist = paint(canvas.width, canvas.height, (x, y) =>
    (y - 90) / 170 > threshold(x, y) ? sky[3] : null
  );
  ctx.globalAlpha = 0.75;
  ctx.drawImage(mist, 0, 0);
  return canvas;
}

const hillTop = (x: number) =>
  96 - Math.sin(x / 130) * 24 - Math.sin(x / 47) * 8;

export function hills(season: Season) {
  const { hill } = SEASON_PALETTE[season];
  const w = 2400;
  const faded = memo<OffscreenCanvas>();
  const canvas = paint(w, 230, (x, y) => {
    const depth = y - hillTop(x);
    if (depth < 0) return null;
    const patches = (noise(x / 9, y / 4) - 0.5) * 0.7;
    return shade(hill, 0.62 - depth / 200 + patches, x, y);
  });
  const ctx = contextOf(canvas);

  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 230; i++) {
      const x = hash(i, row + 20) * w;
      if (noise(x / 60, row * 5) < 0.42) continue;
      const foot = hillTop(x) + 4 + row * 22 + hash(i, row) * 14;
      const isPine = i % 4 !== 0;
      const tree = isPine
        ? pineFor(season, 20 + (i % 3) * 5 + row * 4, i % 4)
        : treeFor(season, 20 + row * 5, i % 5);
      const key = `${tree.width} ${tree.height} ${i % 5} ${isPine}`;
      const image = faded(key, () => fade(tree, hill[1]));
      ctx.drawImage(image, Math.round(x), Math.round(foot - tree.height));
    }
  }
  return canvas;
}

/** Pulls a tree towards the colour of the hill, as distance does. */
function fade(tree: OffscreenCanvas, color: string) {
  const canvas = createCanvas(tree.width, tree.height);
  const ctx = contextOf(canvas);
  ctx.drawImage(tree, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = `${color}77`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}
