import type { Ramp } from "@scene/types";

export type Context =
  CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Pen = (
  color: string,
  x: number,
  y: number,
  w?: number,
  h?: number
) => void;
export type Rgb = [number, number, number];

/** 4×4 ordered dithering thresholds. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16
);
export const threshold = (x: number, y: number) => BAYER[(x & 3) + (y & 3) * 4];

const rgbCache = new Map<string, Rgb>();
export function rgb(hex: string): Rgb {
  let value = rgbCache.get(hex);
  if (!value) {
    value = [1, 3, 5].map((i) =>
      Number.parseInt(hex.slice(i, i + 2), 16)
    ) as Rgb;
    rgbCache.set(hex, value);
  }
  return value;
}

export const clamp = (v: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, v));

/** The number between `a` (`t` = 0) and `b` (`t` = 1). */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Blends two hex colours; `t` = 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const [from, to] = [rgb(a), rgb(b)];
  const channel = (i: number) =>
    Math.round(from[i] * (1 - t) + to[i] * t)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(0)}${channel(1)}${channel(2)}`;
}

export function createCanvas(w: number, h: number): OffscreenCanvas {
  return new OffscreenCanvas(
    Math.max(1, Math.round(w)),
    Math.max(1, Math.round(h))
  );
}

export function contextOf(
  canvas: OffscreenCanvas
): OffscreenCanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  return ctx;
}

/** Fills whole art pixels, so drawings never land between two of them. */
export const penOn =
  (ctx: Context): Pen =>
  (color, x, y, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

/** Builds a picture pixel by pixel; `null` leaves a pixel transparent. */
export function paint(
  w: number,
  h: number,
  colorAt: (x: number, y: number) => string | null
): OffscreenCanvas {
  const canvas = createCanvas(w, h);
  const ctx = contextOf(canvas);
  const image = ctx.createImageData(canvas.width, canvas.height);
  for (let y = 0, i = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++, i += 4) {
      const color = colorAt(x, y);
      if (!color) continue;
      const [r, g, b] = rgb(color);
      image.data[i] = r;
      image.data[i + 1] = g;
      image.data[i + 2] = b;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Picks a dithered colour from a ramp; `v` runs from 0 (dark) to 1. */
export function shade(ramp: Ramp, v: number, x: number, y: number): string {
  const i = Math.floor(v * (ramp.length - 1) + threshold(x, y));
  return ramp[clamp(i, 0, ramp.length - 1)];
}

/** Repaints every opaque pixel in one colour. */
export function tint(source: OffscreenCanvas, color: string): OffscreenCanvas {
  const canvas = createCanvas(source.width, source.height);
  const ctx = contextOf(canvas);
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Seeded random numbers, so that every visitor sees the same world. */
export function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/** A stable random number in 0–1 for a pair of whole numbers. */
export function hash(x: number, y: number): number {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/** Smooth value noise. */
export function noise(x: number, y: number): number {
  const a = Math.floor(x);
  const b = Math.floor(y);
  let u = x - a;
  let v = y - b;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const top = hash(a, b) * (1 - u) + hash(a + 1, b) * u;
  const bottom = hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u;
  return top * (1 - v) + bottom * v;
}

/** Three octaves of `noise`, for rock and soil. */
export const roughNoise = (x: number, y: number) =>
  noise(x, y) * 0.55 +
  noise(x * 2.1, y * 2.1) * 0.3 +
  noise(x * 4.3, y * 4.3) * 0.15;

/** Remembers the result of `make` for each key. */
export function memo<T>(): (key: string, make: () => T) => T {
  const cache = new Map<string, T>();
  return (key, make) => {
    let value = cache.get(key);
    if (value === undefined) {
      value = make();
      cache.set(key, value);
    }
    return value;
  };
}
