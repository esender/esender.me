import {
  type Context,
  hash,
  type Pen,
  paint,
  random,
  shade,
} from "@scene/pixels";
import { BASE, groundAt, toStrip } from "@scene/terrain";
import type { Ramp } from "@scene/types";

/** Plaster colours of the Berlin houses. */
const FACADES: Ramp[] = [
  ["#7f5a5c", "#c08a72", "#dcb08c", "#f0d2a8"],
  ["#6c4a5c", "#a86a6c", "#cb8f82", "#e6b8a0"],
  ["#56607f", "#8b97b4", "#b3bfd3", "#dbe3ee"],
  ["#7d6a4c", "#bda168", "#dbc588", "#f1e3b4"],
  ["#4f6a68", "#7f9f94", "#a7c2b2", "#d0e0d0"],
];
const ROOF: Ramp = ["#6b3c48", "#8d4d4c", "#b06a58"];
const ROOF_SNOW: Ramp = ["#b4c5e0", "#dfe8f5", "#ffffff"];
const IRON = "#2b3050";
const FRAME = "#fff4e0";
const FLOOR_HEIGHT = 27;

export interface House {
  /** World x of the left wall. */
  x: number;
  width: number;
  floors: number;
  facade: number;
}

/** A Berlin tenement with cornice, frames, balconies and a shop. */
export function tenement(
  ctx: Context,
  pen: Pen,
  { x: worldX, width: w, floors, facade }: House,
  winter: boolean
) {
  const x = toStrip(worldX);
  const wall = FACADES[facade];
  const h = floors * FLOOR_HEIGHT + 34;
  const y = BASE + 4 - h;
  const next = random(w * 7 + facade * 31 + floors);

  const plaster = paint(w, h, (a, b) => {
    const grain = (hash(a >> 1, b >> 1) - 0.5) * 0.2;
    const base = b > h - 32 ? 0.24 : 0;
    return shade(wall, 0.66 - (a / w) * 0.22 + grain - base, a, b);
  });
  ctx.drawImage(plaster, x, y);
  ctx.drawImage(mansard(w, winter), x - 3, y - 22);

  // Dormers
  for (let a = 14; a < w - 14; a += 34) {
    pen(wall[1], x + a, y - 18, 13, 16);
    pen(wall[3], x + a, y - 18, 1, 16);
    pen(next() < 0.6 ? "#ffd98a" : "#3c4a74", x + a + 3, y - 14, 7, 10);
    pen(wall[3], x + a + 6, y - 14, 1, 10);
    pen(winter ? "#ffffff" : ROOF[0], x + a - 2, y - 20, 17, 3);
  }

  // Cornice
  pen(wall[3], x - 3, y, w + 6, 2);
  pen(wall[2], x - 2, y + 2, w + 4, 2);
  pen(wall[0], x - 1, y + 4, w + 2);
  for (let a = 0; a < w; a += 5) pen(wall[0], x + a, y + 5, 2, 2);

  // Windows
  const columns = Math.floor((w - 8) / 19);
  const margin = (w - columns * 19) / 2;
  for (let floor = 0; floor < floors; floor++) {
    const top = y + 10 + floor * FLOOR_HEIGHT;
    if (floor) pen(wall[1], x, top - 4, w);
    for (let i = 0; i < columns; i++) {
      const left = Math.round(x + margin + i * 19 + 4);
      const lit = next() < (winter ? 0.62 : 0.34);
      windowAt(pen, wall, left, top, lit, winter, next);
      const hasBalcony = floor > 0 && i === columns >> 1 && facade % 2 === 0;
      if (hasBalcony) balcony(pen, wall, left, top, winter);
    }
  }

  const shopTop = y + h - 24;
  pen(wall[0], x, shopTop - 5, w);
  door(pen, x + 8, shopTop);
  if (w > 70) shop(pen, x, shopTop, w);
}

function mansard(w: number, winter: boolean) {
  return paint(w + 6, 24, (a, b) => {
    const slope = (24 - b) * 0.42;
    if (a < slope || a > w + 5 - slope) return null;
    if (winter) {
      if (b >= 21) return "#8b5a55";
      return shade(ROOF_SNOW, 0.9 - (a / w) * 0.5, a, b);
    }
    if (b % 4 === 3) return "#5a3344";
    const seam = (a + (b >> 2) * 3) % 6 === 0 ? -0.4 : 0;
    return shade(ROOF, 0.75 - (a / w) * 0.5 + seam, a, b);
  });
}

function windowAt(
  pen: Pen,
  wall: Ramp,
  x: number,
  y: number,
  lit: boolean,
  winter: boolean,
  next: () => number
) {
  pen(wall[3], x - 1, y - 1, 13);
  pen(wall[3], x - 1, y, 1, 18);
  pen(wall[0], x + 11, y, 1, 18);
  pen(lit ? "#ffcf70" : "#46568a", x, y, 11, 17);
  pen(lit ? "#ffe9a8" : "#6f84b4", x, y, 11, 5);
  if (lit && next() < 0.5) pen("#d98f52", x, y + 5, 3, 12); // curtain
  pen(FRAME, x + 5, y, 1, 17);
  pen(FRAME, x, y + 5, 11);
  pen(wall[0], x - 2, y + 18, 15);
  pen(winter ? "#ffffff" : wall[3], x - 2, y + 17, 15);
  if (!lit && next() < 0.25) {
    const flowers = ["#e0466c", "#ffd75e", "#ffffff"];
    for (let a = 0; a < 11; a += 2) {
      pen(winter ? "#4c8159" : flowers[a % 3], x + a, y + 15, 1, 2);
    }
  }
}

function balcony(pen: Pen, wall: Ramp, x: number, y: number, winter: boolean) {
  pen(wall[0], x - 5, y + 19, 21, 2);
  for (let a = 0; a < 21; a += 2) pen(IRON, x - 5 + a, y + 11, 1, 8);
  pen(IRON, x - 5, y + 11, 21);
  if (winter) pen("#ffffff", x - 5, y + 10, 21);
}

function door(pen: Pen, x: number, y: number) {
  pen("#3a2430", x, y, 13, 24);
  pen("#5b3a36", x + 1, y + 1, 5, 23);
  pen("#5b3a36", x + 7, y + 1, 5, 23);
  pen("#ffd98a", x + 1, y + 1, 11, 4);
}

function shop(pen: Pen, x: number, y: number, w: number) {
  pen(IRON, x + 28, y, w - 36, 20);
  pen("#ffdf96", x + 30, y + 2, w - 40, 15);
  pen("#f7bd5e", x + 30, y + 12, w - 40, 5);
  const goods = ["#c4254f", "#3f8f6a", "#33508f"];
  for (let a = 34; a < w - 14; a += 8) pen(goods[a % 3], x + a, y + 9, 5, 5);
  for (let a = 26; a < w - 6; a += 6) {
    const white = Math.floor(a / 6) % 2 === 1;
    pen(white ? "#ffffff" : "#c4254f", x + a, y - 4, 6, 5);
    pen(white ? "#d5dbe8" : "#8f1a3a", x + a, y + 1, 6, 2);
  }
}

export function streetLamp(pen: Pen, worldX: number) {
  const y = Math.round(groundAt(worldX));
  const x = toStrip(worldX);
  pen(IRON, x, y - 46, 2, 47);
  pen("#4a5380", x, y - 46, 1, 47);
  pen(IRON, x - 2, y - 3, 6, 4);
  pen(IRON, x - 4, y - 48, 10, 2);
  pen("#ffe9a8", x - 3, y - 46, 8, 7);
  pen("#fff8dc", x - 1, y - 45, 4, 4);
}
