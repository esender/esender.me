import { type Context, hash, type Pen, paint, shade } from "@scene/pixels";
import type { Ramp } from "@scene/types";

/** What an object gets to draw itself with. */
export interface DrawContext {
  ctx: Context;
  pen: Pen;
  /** The middle of the object, in strip pixels. */
  x: number;
  /** The ground under the object, in strip pixels. */
  y: number;
  winter: boolean;
}

/** A wall or a deck made of planks. */
export function planks(
  pen: Pen,
  wood: Ramp,
  x: number,
  y: number,
  w: number,
  h: number,
  plank = 5
) {
  pen(wood[1], x, y, w, h);
  for (let row = 0; row < h; row += plank) {
    pen(wood[2], x, y + row, w);
    pen(wood[0], x, y + row + plank - 1, w);
  }
  for (let i = 0; i < (w * h) / 40; i++) {
    const color = hash(i, w) > 0.5 ? wood[0] : wood[2];
    pen(color, x + hash(i, 1) * (w - 4), y + hash(i, 2) * (h - 1), 3);
  }
}

const ROOF_SNOW: Ramp = ["#a9bddb", "#dbe6f4", "#ffffff"];

/** A pointed roof with shingles, or with snow on it. */
export function gable(
  { ctx, winter }: DrawContext,
  tiles: Ramp,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const image = paint(w, h, (a, b) => {
    const slope = (h - b) * (w / 2 / h) * 0.94;
    if (a < slope || a > w - 1 - slope) return null;
    if (winter && b < h - 3) {
      return shade(ROOF_SNOW, 0.95 - (a / w) * 0.6, a, b);
    }
    if (b % 5 === 4) return tiles[0];
    const seam = (a + Math.floor(b / 5) * 4) % 8 === 0 ? 0.4 : 0;
    return shade(tiles, 0.8 - (a / w) * 0.6 - seam, a, b);
  });
  ctx.drawImage(image, x, y);
}
