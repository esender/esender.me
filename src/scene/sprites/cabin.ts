import { WOOD } from "@scene/palettes";
import { hash, paint, shade } from "@scene/pixels";
import type { Ramp } from "@scene/types";
import { type DrawContext, gable, planks } from "./builder";

const ROOF: Ramp = ["#2c3866", "#43548c", "#6579ad"];
const BRICK: Ramp = ["#5f3c40", "#8f5a52", "#b07a68"];
const LETTERBOX: Ramp = ["#8f1a3a", "#c4254f", "#e8557a"];

export function cabin(context: DrawContext) {
  const { pen, x, y, winter } = context;
  planks(pen, WOOD, x - 46, y - 48, 92, 49, 7);
  for (let i = 0; i < 7; i++) {
    // Log ends
    pen(WOOD[3], x - 49, y - 47 + i * 7, 4, 5);
    pen(WOOD[3], x + 45, y - 47 + i * 7, 4, 5);
    pen(WOOD[1], x - 48, y - 46 + i * 7, 2, 3);
    pen(WOOD[1], x + 46, y - 46 + i * 7, 2, 3);
  }

  // Chimney
  planks(pen, BRICK, x + 18, y - 100, 14, 40, 4);
  pen(winter ? "#ffffff" : BRICK[0], x + 16, y - 102, 18, 3);
  gable(context, ROOF, x - 58, y - 86, 116, 40);

  // Window with curtains
  pen("#fff4e0", x - 36, y - 38, 34, 25);
  pen("#ffcf70", x - 34, y - 36, 30, 21);
  pen("#ffe9a8", x - 34, y - 36, 30, 8);
  pen("#d98f52", x - 34, y - 36, 4, 21);
  pen("#d98f52", x - 8, y - 36, 4, 21);
  pen("#fff4e0", x - 20, y - 36, 1, 21);
  pen("#fff4e0", x - 34, y - 27, 30);
  pen(WOOD[1], x - 27, y - 21, 8, 6);

  // Door
  pen(WOOD[0], x + 12, y - 37, 22, 38);
  pen(WOOD[2], x + 14, y - 35, 18, 36);
  pen(WOOD[1], x + 23, y - 35, 1, 36);
  pen("#ffcf70", x + 17, y - 31, 12, 8);
  pen("#f0b53a", x + 28, y - 17, 2, 2);
  pen("#8b90a8", x + 8, y - 1, 30, 3);

  if (winter) {
    for (let i = 0; i < 23; i++) {
      pen("#e6f1fb", x - 56 + i * 5, y - 46, 2, 2 + hash(i, 4) * 6);
    }
  }
  pen("#ffe9a8", x + 38, y - 36, 4, 6);
}

export function letterbox({ ctx, pen, x, y, winter }: DrawContext) {
  pen(WOOD[1], x - 2, y - 30, 5, 31);
  pen(WOOD[3], x - 2, y - 30, 1, 31);

  const box = paint(38, 21, (a, b) => {
    if (a < 13) {
      // The round front with its slot
      if (b < 7 && Math.hypot(a - 6.5, b - 6.5) > 6.8) return null;
      const door = a > 1 && a < 11 && b > 3 && b < 18;
      if (!door) return "#5f1230";
      return b === 9 ? "#fff4e0" : "#8f1a3a";
    }
    if (b < 7 && a > 31 && Math.hypot(a - 31, b - 6.5) > 6.8) return null;
    return shade(LETTERBOX, 0.9 - b / 24, a, b);
  });
  ctx.drawImage(box, x - 19, y - 47);

  // Flag and a letter
  pen("#f0b53a", x + 9, y - 56, 2, 16);
  pen("#f0b53a", x + 11, y - 56, 8, 6);
  pen("#ffffff", x - 25, y - 42, 9, 6);
  pen("#c9d3e3", x - 24, y - 40, 7);
  if (winter) pen("#ffffff", x - 13, y - 49, 28, 3);
}
