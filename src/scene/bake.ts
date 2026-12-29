import { SEASON_PALETTE, SOIL, WARM, WOOD } from "@scene/palettes";
import {
  contextOf,
  createCanvas,
  hash,
  noise,
  type Pen,
  paint,
  penOn,
  type Rgb,
  rgb,
  roughNoise,
  shade,
} from "@scene/pixels";
import { OBJECTS, objectX } from "@scene/places";
import {
  BASE,
  GAP,
  groundAt,
  isLake,
  isStreet,
  LAKE_LEFT,
  SILHOUETTE_HEIGHT,
  STREET_LAMPS,
  STRIP_HEIGHT,
  STRIP_LEFT,
  STRIP_WIDTH,
  toStrip,
} from "@scene/terrain";
import type { Layers, Ramp, Season } from "@scene/types";
import { planks } from "./sprites/builder";
import { farMountains, hills } from "./sprites/landscape";
import { type House, streetLamp, tenement } from "./sprites/street";
import { pineFor, treeFor } from "./sprites/trees";

const HOUSES: House[] = [
  { x: -440, width: 92, floors: 4, facade: 1 },
  { x: -344, width: 78, floors: 3, facade: 3 },
  { x: -262, width: 100, floors: 4, facade: 2 },
  { x: 152, width: 96, floors: 4, facade: 0 },
  { x: 252, width: 80, floors: 3, facade: 4 },
  { x: 336, width: 98, floors: 4, facade: 1 },
  { x: -30, width: 74, floors: 2, facade: 3 },
];

const SILHOUETTE_TOP = BASE - 236;

/** Bakes every layer of a season. Slow: call it from a worker. */
export function bakeSeason(season: Season): Layers {
  const main = bakeMain(season);
  const { glowing, glass } = splitWindows(main);
  const silhouette = bakeSilhouette(main);
  return {
    main: main.transferToImageBitmap(),
    far: farMountains(season).transferToImageBitmap(),
    hills: hills(season).transferToImageBitmap(),
    silhouette: silhouette.transferToImageBitmap(),
    glowing: glowing.map((c) => c.transferToImageBitmap()),
    glass: glass.map((c) => c.transferToImageBitmap()),
  };
}

/** The strip that the hiker walks along: houses, trees, objects, ground. */
export function bakeMain(season: Season): OffscreenCanvas {
  const canvas = createCanvas(STRIP_WIDTH, STRIP_HEIGHT);
  const ctx = contextOf(canvas);
  const pen = penOn(ctx);
  const winter = season === "winter";

  for (const house of HOUSES) tenement(ctx, pen, house, winter);
  plantTrees(ctx, season);
  for (const object of Object.values(OBJECTS)) {
    const x = objectX(object);
    const y = Math.round(groundAt(x)) + 1;
    object.draw({ ctx, pen, x: toStrip(x), y, winter });
  }
  for (const x of STREET_LAMPS) streetLamp(pen, x);
  ctx.drawImage(bakeGround(season), 0, GROUND_TOP);
  scatter(pen, season);
  pier(pen);
  return canvas;
}

function plantTrees(ctx: OffscreenCanvasRenderingContext2D, season: Season) {
  const objects = Object.values(OBJECTS).map(objectX);
  for (const front of [false, true]) {
    const row = front ? 1 : 0;
    for (let i = 0; i < 150; i++) {
      const x = STRIP_LEFT + i * 27 + hash(i, row) * 18;
      if (x < 450 && x > -470) continue; // the city
      const place = Math.round(x / GAP);
      const fromCentre = x - place * GAP;
      const clearance = front ? 78 : 40;
      if (objects.some((o) => Math.abs(o - x) < clearance)) continue;
      if (isLake(x) || isLake(x + 14)) continue;
      if (front && Math.abs(fromCentre) < 30) continue;

      const dense = place === 3 || (place === 4 && fromCentre > 130);
      const density = dense ? 0.85 : front ? 0.42 : 0.62;
      if (hash(i, row + 5) > density) continue;

      const seed = Math.floor(hash(i, 9) * 5);
      const size = front ? 88 + seed * 12 : 60 + seed * 8;
      const pines = place === 2 || place === 4 ? 0.65 : 0.35;
      const tree =
        hash(i, row + 12) < pines
          ? pineFor(season, size + 14, seed)
          : treeFor(season, size, seed);
      const foot = groundAt(x) + (front ? 3 : 0);
      ctx.drawImage(
        tree,
        Math.round(toStrip(x) - tree.width / 2),
        Math.round(foot - tree.height)
      );
    }
  }
}

const GROUND_TOP = 300;
const COBBLES: Ramp = ["#6d7088", "#8f92a6", "#b7b8c4"];
const STONES: Ramp = ["#66606f", "#8c8794", "#b5b1b8"];

function bakeGround(season: Season): OffscreenCanvas {
  const { grass } = SEASON_PALETTE[season];
  const winter = season === "winter";

  const cobbles = (a: number, b: number, depth: number) => {
    if (depth < 2) return winter ? "#ffffff" : "#d3cdd0";
    const row = Math.floor((depth - 2) / 6);
    const inStone = (a + row * 5) % 11;
    if ((depth - 2) % 6 === 5 || inStone === 0) return "#4f5268";
    if (winter && hash(a >> 1, b) > 0.7) return "#e6eef8";
    const stone = hash(Math.floor((a + row * 5) / 11), row) - 0.5;
    return shade(COBBLES, 0.7 - inStone / 20 + stone * 0.6, a, b);
  };

  return paint(STRIP_WIDTH, STRIP_HEIGHT - GROUND_TOP, (a, b) => {
    const x = a + STRIP_LEFT;
    const depth = b + GROUND_TOP - Math.round(groundAt(x));
    if (isLake(x)) return null;
    if (depth < 0) {
      const blade =
        depth > -4 && !isStreet(x) && hash(a, 7) > 0.45 - (depth + 3) * 0.17;
      return blade ? grass[hash(a, 3) > 0.5 ? 3 : 2] : null;
    }
    if (isStreet(x) && depth < 20) return cobbles(a, b, depth);

    const turf = 13 + noise(a / 9, 2) * 9;
    if (depth < turf) {
      const grain = (hash(a, b) - 0.5) * 0.5;
      return shade(grass, 0.95 - (depth / turf) * 0.8 + grain, a, b);
    }
    const stone = noise(a / 7, b / 5 + 40);
    if (stone > 0.8) return shade(STONES, (stone - 0.8) * 5, a, b);
    const clods = (roughNoise(a / 13, b / 7) - 0.5) * 0.7;
    return shade(SOIL, 0.78 - (depth - turf) / 90 + clods, a, b);
  });
}

/** Flowers, fallen petals, leaves or lumps of snow on the grass. */
function scatter(pen: Pen, season: Season) {
  const flowers = ["#ffe48a", "#ffffff", "#f3a6c4"];
  const { leaf } = SEASON_PALETTE[season];
  for (let i = 0; i < 420; i++) {
    const x = STRIP_LEFT + hash(i, 77) * STRIP_WIDTH;
    if (isStreet(x) || isLake(x)) continue;
    const y = groundAt(x) + 2 + hash(i, 78) * 10;
    if (!leaf) {
      pen("#c3d3ea", toStrip(x), y, 5);
      continue;
    }
    const color = season === "summer" ? flowers[i % 3] : leaf[2 + (i % 3)];
    pen(color, toStrip(x), y, 2, season === "autumn" ? 1 : 2);
  }
}

function pier(pen: Pen) {
  const left = toStrip(LAKE_LEFT + 1);
  planks(pen, WOOD, left, BASE - 1, 120, 5, 5);
  for (let i = 6; i < 120; i += 22) {
    pen(WOOD[1], left + i, BASE + 4, 4, 24);
    pen(WOOD[2], left + i, BASE + 4, 1, 24);
  }
}

const rgbKey = (r: number, g: number, b: number) => (r << 16) | (g << 8) | b;

/** Copies lit windows out of the picture, so they can be switched on and off. */
function splitWindows(main: OffscreenCanvas) {
  const { width, height } = main;
  const source = contextOf(main).getImageData(0, 0, width, height).data;
  const warm = new Map<number, { on: Rgb; off: Rgb }>();
  for (const [on, off] of Object.entries(WARM)) {
    warm.set(rgbKey(...rgb(on)), { on: rgb(on), off: rgb(off) });
  }
  const blank = () => [0, 1, 2].map(() => new ImageData(width, height));
  const glowing = blank();
  const glass = blank();

  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      if (!source[i + 3]) continue;
      const color = warm.get(rgbKey(source[i], source[i + 1], source[i + 2]));
      if (!color) continue;
      // One group per window-sized cell, so that a window switches as a whole.
      const cell = hash(Math.floor(x / 38), Math.floor((y + 9) / 27));
      const group = Math.floor(cell * 3);
      glowing[group].data.set([...color.on, 255], i);
      glass[group].data.set([...color.off, 255], i);
    }
  }

  const toCanvas = (data: ImageData) => {
    const canvas = createCanvas(width, height);
    contextOf(canvas).putImageData(data, 0, 0);
    return canvas;
  };
  return { glowing: glowing.map(toCanvas), glass: glass.map(toCanvas) };
}

function bakeSilhouette(main: OffscreenCanvas): OffscreenCanvas {
  const canvas = createCanvas(STRIP_WIDTH, SILHOUETTE_HEIGHT);
  const ctx = contextOf(canvas);
  ctx.drawImage(main, 0, -SILHOUETTE_TOP);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#101638";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}
