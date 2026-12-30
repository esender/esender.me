import { WARM } from "@scene/palettes";
import {
  type Context,
  contextOf,
  createCanvas,
  hash,
  type Rgb,
  rgb,
} from "@scene/pixels";
import type { Windows } from "@scene/types";

/** One window fits into a cell, so it switches on and off as a whole. */
const CELL_WIDTH = 38;
const CELL_HEIGHT = 27;
/** The first row of cells begins this far above the picture. */
const CELL_SHIFT = 9;
const GROUPS = 3;

/** The atlas holds pairs of rows: lit cells, and below them the same as glass. */
const COLUMNS = 32;
const atlasX = (index: number) => (index % COLUMNS) * CELL_WIDTH;
const atlasY = (index: number) => Math.floor(index / COLUMNS) * 2 * CELL_HEIGHT;

const rgbKey = (r: number, g: number, b: number) => (r << 16) | (g << 8) | b;

/**
 * Copies the windows out of the picture, so they can be switched on and off.
 * Only cells with a window are kept: they cover very little of the strip.
 */
export function splitWindows(main: OffscreenCanvas): Windows {
  const { width, height } = main;
  const source = contextOf(main).getImageData(0, 0, width, height).data;
  const warm = new Map<number, { on: Rgb; off: Rgb }>();
  for (const [on, off] of Object.entries(WARM)) {
    warm.set(rgbKey(...rgb(on)), { on: rgb(on), off: rgb(off) });
  }

  const indexes = new Map<string, number>();
  const cells: Windows["cells"] = [];
  const pixels: { x: number; y: number; on: Rgb; off: Rgb }[] = [];
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      if (!source[i + 3]) continue;
      const color = warm.get(rgbKey(source[i], source[i + 1], source[i + 2]));
      if (!color) continue;
      const column = Math.floor(x / CELL_WIDTH);
      const row = Math.floor((y + CELL_SHIFT) / CELL_HEIGHT);
      const left = column * CELL_WIDTH;
      const top = row * CELL_HEIGHT - CELL_SHIFT;
      const key = `${column} ${row}`;
      let index = indexes.get(key);
      if (index === undefined) {
        index = cells.length;
        indexes.set(key, index);
        const group = Math.floor(hash(column, row) * GROUPS);
        cells.push({ x: left, y: top, group });
      }
      pixels.push({
        x: atlasX(index) + x - left,
        y: atlasY(index) + y - top,
        ...color,
      });
    }
  }

  const rows = Math.max(1, Math.ceil(cells.length / COLUMNS)) * 2;
  const image = new ImageData(COLUMNS * CELL_WIDTH, rows * CELL_HEIGHT);
  for (const { x, y, on, off } of pixels) {
    image.data.set([...on, 255], (y * image.width + x) * 4);
    image.data.set([...off, 255], ((y + CELL_HEIGHT) * image.width + x) * 4);
  }
  const atlas = createCanvas(image.width, image.height);
  contextOf(atlas).putImageData(image, 0, 0);
  return { atlas: atlas.transferToImageBitmap(), cells };
}

/**
 * Draws the windows over a strip whose corner is at `left`, `top`. `glow` and
 * `glass` give the opacity of the lit window and of the pane for each group.
 */
export function drawWindows(
  ctx: Context,
  { atlas, cells }: Windows,
  left: number,
  top: number,
  glow: (group: number) => number,
  glass: (group: number) => number
) {
  const draw = (index: number, row: number, alpha: number) => {
    if (alpha <= 0) return;
    const { x, y } = cells[index];
    ctx.globalAlpha = alpha;
    ctx.drawImage(
      atlas,
      atlasX(index),
      atlasY(index) + row * CELL_HEIGHT,
      CELL_WIDTH,
      CELL_HEIGHT,
      left + x,
      top + y,
      CELL_WIDTH,
      CELL_HEIGHT
    );
  };
  for (const [index, { group }] of cells.entries()) {
    draw(index, 1, glass(group));
    draw(index, 0, glow(group));
  }
  ctx.globalAlpha = 1;
}
