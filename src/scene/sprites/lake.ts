import { SEASON_PALETTE, WOOD } from "@scene/palettes";
import {
  contextOf,
  createCanvas,
  paint,
  random,
  shade,
  tint,
} from "@scene/pixels";
import type { Ramp } from "@scene/types";
import type { DrawContext } from "./builder";
import { mountains, skyImage } from "./landscape";
import { pineFor } from "./trees";

const LENS: Ramp = ["#152042", "#2a4480", "#5b8cc8"];

/** A large camera on a tripod. */
export function camera({ ctx, pen, x, y }: DrawContext) {
  for (let i = 0; i < 44; i++) {
    pen("#22243a", x - 1 - i * 0.42, y - 43 + i, 2);
    pen("#22243a", x + i * 0.42, y - 43 + i, 2);
    pen("#4a5075", x, y - 43 + i);
  }
  pen("#22243a", x - 10, y - 20, 20);

  pen("#1a1b2e", x - 19, y - 70, 38, 26);
  pen("#3b3f5c", x - 19, y - 70, 38, 4);
  pen("#5a6084", x - 19, y - 70, 38);
  pen("#1a1b2e", x - 7, y - 77, 15, 8);
  pen("#5a6084", x - 7, y - 77, 15);
  pen("#8b97b4", x + 11, y - 73, 5, 3);
  pen("#d8433b", x + 13, y - 63, 3, 3);

  const lens = paint(23, 23, (a, b) => {
    const d = Math.hypot(a - 11, b - 11);
    if (d > 11.3) return null;
    if (d > 9) return "#8b97b4";
    if (d > 7.4) return "#2b3050";
    if (Math.hypot(a - 8, b - 8) < 2) return "#e6f6ff";
    return shade(LENS, 0.75 - d / 12 - (a - 11) / 30, a, b);
  });
  ctx.drawImage(lens, x - 12, y - 68);
}

/** Three prints drying on a line. */
export function printsOnLine({ ctx, pen, x, y }: DrawContext) {
  for (const post of [-46, 44]) {
    pen(WOOD[1], x + post, y - 70, 4, 71);
    pen(WOOD[3], x + post, y - 70, 1, 71);
  }
  for (let i = -43; i < 45; i++) {
    pen("#22243a", x + i, y - 58 - (i * i) / 330);
  }
  const prints = [
    { left: -38, picture: cityPrint(2) },
    { left: -10, picture: fogPrint(3) },
    { left: 18, picture: lakePrint(4) },
  ];
  for (const { left, picture } of prints) {
    pen("#00000033", x + left + 2, y - 54, 24, 30);
    pen("#fffdf6", x + left, y - 56, 24, 30);
    ctx.drawImage(picture, 50, 10, 140, 130, x + left + 2, y - 54, 20, 19);
    pen("#d1962a", x + left + 11, y - 60, 2, 6);
  }
}

const PRINT_W = 240;
const PRINT_H = 150;
const PALETTE = SEASON_PALETTE.autumn;
const PRINT_SKY: Ramp = ["#5a5a9e", "#9a739f", "#d98f86", "#f3b878", "#fbdf9d"];
const FOG: Ramp = [
  "#dfe5e4",
  "#c3cfd0",
  "#a3b4b6",
  "#7f9598",
  "#5a7276",
  "#38515a",
];

function blankPrint(seed: number) {
  const canvas = createCanvas(PRINT_W, PRINT_H);
  return { canvas, ctx: contextOf(canvas), next: random(seed * 31 + 7) };
}

function cityPrint(seed: number) {
  const { canvas, ctx, next } = blankPrint(seed);
  ctx.drawImage(skyImage(PRINT_W, 110, PRINT_SKY), 0, 0);
  const walls = ["#2a2c5a", "#343668", "#1f2148"];
  for (let i = 0; i < 16; i++) {
    const w = 14 + next() * 18;
    const h = 24 + next() * 44;
    const x = i * 16 - 8;
    ctx.fillStyle = walls[i % 3];
    ctx.fillRect(x, PRINT_H - h, w, h);
    for (let a = 3; a < w - 3; a += 5) {
      for (let b = 4; b < h - 4; b += 7) {
        if (next() <= 0.45) continue;
        ctx.fillStyle = next() > 0.3 ? "#ffd27a" : "#ffb15c";
        ctx.fillRect(x + a, PRINT_H - h + b, 2, 3);
      }
    }
  }
  return canvas;
}

function fogPrint(seed: number) {
  const { canvas, ctx, next } = blankPrint(seed);
  ctx.drawImage(skyImage(PRINT_W, PRINT_H, [FOG[1], FOG[0], FOG[1]]), 0, 0);
  for (let row = 1; row < 6; row++) {
    for (let i = 0; i < 9; i++) {
      const h = 40 + row * 11 + next() * 24;
      const pine = pineFor("summer", Math.round(h / 6) * 6, i % 4);
      const x = Math.round(i * 30 + next() * 24 - 24);
      ctx.drawImage(tint(pine, FOG[row]), x, Math.round(70 + row * 17 - h));
    }
  }
  return canvas;
}

function lakePrint(seed: number) {
  const { canvas, ctx, next } = blankPrint(seed);
  ctx.drawImage(skyImage(PRINT_W, 110, PRINT_SKY), 0, 0);
  ctx.drawImage(mountains(PRINT_W, 110, 78, "autumn", seed), 0, 0);
  const above = createCanvas(PRINT_W, 110);
  contextOf(above).drawImage(canvas, 0, 0);
  for (let j = 0; j < 52; j++) {
    const ripple = Math.round(Math.sin(j / 2.3) * (1 + j / 16));
    const from = 96 - j * 1.4;
    ctx.drawImage(above, 0, from, PRINT_W, 1, ripple, 98 + j, PRINT_W, 1);
  }
  ctx.fillStyle = `${PALETTE.sea[1]}66`;
  ctx.fillRect(0, 98, PRINT_W, 52);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = PALETTE.sea[3];
    ctx.fillRect(next() * PRINT_W, 100 + next() * 48, 3 + next() * 7, 1);
  }
  ctx.drawImage(pineFor("autumn", 90, 1), 4, 62);
  ctx.drawImage(pineFor("autumn", 72, 2), 38, 80);
  return canvas;
}
