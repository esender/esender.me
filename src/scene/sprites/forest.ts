import { WOOD } from "@scene/palettes";
import { paint, shade } from "@scene/pixels";
import type { Ramp } from "@scene/types";
import type { DrawContext } from "./builder";

const TENT_FRONT: Ramp = ["#c2671c", "#e8892a", "#ffb552"];
const TENT_SIDE: Ramp = ["#8f4a1c", "#b86220", "#dd8128"];
const TENT_INSIDE: Ramp = ["#2a1a36", "#4a2f4a", "#ffcf70"];

/** A tent, lit from the inside, with a campfire next to it. */
export function tent({ ctx, pen, x, y }: DrawContext) {
  const image = paint(88, 54, (a, b) => {
    const up = 54 - b;
    const left = up * 0.72;
    if (a < left || a > 87 - up * 0.46) return null;
    if (a >= left + b * 1.1) {
      const folds = Math.sin(a / 5) * 0.08;
      return shade(TENT_SIDE, 0.8 - a / 120 - b / 160 + folds, a, b);
    }
    const middle = left + b * 0.55;
    if (Math.abs(a - middle) < (b - 16) * 0.24) {
      return shade(TENT_INSIDE, (b / 54) * 0.9, a, b);
    }
    return shade(TENT_FRONT, 0.7 - b / 130, a, b);
  });
  ctx.drawImage(image, x - 44, y - 53);

  // Peg and guy rope
  pen("#f4e2c0", x - 48, y - 1, 1, 2);
  for (let i = 0; i < 12; i++) pen("#f4e2c0", x + 44 + i * 0.8, y - 12 + i);

  // Campfire
  const fire = x + 58;
  pen(WOOD[1], fire - 8, y - 2, 7, 3);
  pen(WOOD[1], fire - 3, y - 3, 7, 3);
  pen(WOOD[1], fire + 2, y - 2, 7, 3);
  pen("#e8641e", fire - 3, y - 9, 7, 7);
  pen("#ffb030", fire - 2, y - 12, 4, 9);
  pen("#ffe9a8", fire - 1, y - 7, 2, 4);
}

export function signpost({ pen, x, y }: DrawContext) {
  pen(WOOD[1], x - 2, y - 56, 5, 57);
  pen(WOOD[3], x - 2, y - 56, 1, 57);
  const boards = [
    { left: -26, top: -54, w: 46, color: "#fff4dc", toRight: true },
    { left: -18, top: -38, w: 46, color: "#f0b53a", toRight: false },
    { left: -24, top: -22, w: 40, color: "#cfe3b8", toRight: true },
  ];
  for (const { left, top, w, color, toRight } of boards) {
    const [bx, by] = [x + left, y + top];
    pen(color, bx, by, w, 11);
    pen("#00000022", bx, by + 9, w, 2);
    for (let i = 0; i < 6; i++) {
      pen(color, toRight ? bx + w + i : bx - 1 - i, by + i, 1, 11 - i * 2);
    }
    pen("#1c2a4a", bx + 6, by + 4, w - 18, 2);
    pen("#c4254f", bx + w - 9, by + 3, 4, 4);
  }
}
