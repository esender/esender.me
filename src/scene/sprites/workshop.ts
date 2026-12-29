import { WOOD } from "@scene/palettes";
import type { Ramp } from "@scene/types";
import { type DrawContext, gable, planks } from "./builder";

const ROOF: Ramp = ["#6b2a34", "#96413c", "#bd5f4a"];

export function workshop(context: DrawContext) {
  const { pen, x, y, winter } = context;
  planks(pen, WOOD, x - 40, y - 46, 80, 47, 6);
  gable(context, ROOF, x - 48, y - 78, 96, 34);

  // Door
  pen(WOOD[0], x - 32, y - 34, 24, 35);
  pen(WOOD[1], x - 30, y - 32, 20, 33);
  pen("#ffcf70", x - 29, y - 31, 18, 12);
  pen(WOOD[3], x - 20, y - 32, 1, 33);

  // Window with tools behind it
  pen("#fff4e0", x + 2, y - 36, 30, 22);
  pen("#ffcf70", x + 4, y - 34, 26, 18);
  pen("#ffe9a8", x + 4, y - 34, 26, 6);
  pen("#fff4e0", x + 16, y - 34, 1, 18);
  pen("#fff4e0", x + 4, y - 26, 26);
  pen(WOOD[1], x + 7, y - 24, 1, 8);
  pen("#2b3050", x + 20, y - 22, 7, 6);
  pen(winter ? "#ffffff" : WOOD[3], x + 1, y - 14, 32, 2);

  // Bench
  pen(WOOD[2], x + 36, y - 20, 22, 2);
  pen(WOOD[1], x + 38, y - 18, 2, 19);
  pen(WOOD[1], x + 54, y - 18, 2, 19);
  pen("#d8433b", x + 42, y - 25, 8, 5);
}

/** A timber frame that is still being built. */
export function buildingSite({ pen, x, y, winter }: DrawContext) {
  pen("#8b90a8", x - 34, y - 8, 68, 9);
  pen("#b3b9cc", x - 34, y - 8, 68, 2);
  for (const post of [-32, -11, 10, 30]) {
    pen("#c08345", x + post, y - 48, 3, 40);
    pen("#e0a562", x + post, y - 48, 1, 40);
  }
  for (const beam of [-48, -30]) {
    pen("#c08345", x - 34, y + beam, 69, 3);
    pen("#e0a562", x - 34, y + beam, 69);
  }
  for (let i = 0; i < 18; i++) {
    pen("#96613a", x - 30 + i, y - 12 - i, 2);
    pen("#c08345", x - 32 + i * 1.8, y - 48 - i * 0.9, 3, 2);
  }

  // Ladder
  pen(WOOD[2], x + 40, y - 40, 2, 41);
  pen(WOOD[2], x + 50, y - 40, 2, 41);
  for (let i = 0; i < 6; i++) pen(WOOD[3], x + 41, y - 36 + i * 6, 10);

  // Toolbox and a stack of boards
  pen("#f0b53a", x - 22, y - 16, 12, 8);
  pen("#d1962a", x - 22, y - 11, 12, 3);
  for (let i = 0; i < 4; i++) {
    pen(WOOD[3], x + 6, y - 11 - i * 3, 20 - i * 2, 2);
    pen(WOOD[2], x + 6, y - 9 - i * 3, 20 - i * 2);
  }
  if (winter) {
    pen("#ffffff", x - 34, y - 50, 69, 2);
    pen("#ffffff", x + 8, y - 21, 13, 2);
  }
}
