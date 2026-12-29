import { paint, shade } from "@scene/pixels";
import type { Ramp } from "@scene/types";
import type { DrawContext } from "./builder";

const CONCRETE: Ramp = ["#7f8cab", "#a9b5cd", "#d3dcea", "#f5f8fc"];
const STEEL: Ramp = ["#4c5a80", "#6b789a", "#98a5c0", "#c9d3e3", "#ffffff"];

/** The TV tower on Alexanderplatz. */
export function tvTower({ ctx, pen, x, y }: DrawContext) {
  for (let i = 0; i < 160; i++) {
    const half = 3 + Math.floor(i / 34);
    for (let a = -half; a < half; a++) {
      const color = shade(CONCRETE, 0.62 - (a / half) * 0.42, x + a, i);
      pen(color, x + a, y - 160 + i);
    }
  }

  const sphere = paint(49, 49, (a, b) => {
    if (Math.hypot(a - 24, b - 24) > 24) return null;
    if (b > 19 && b < 23) return a % 4 ? "#ffdf8c" : STEEL[1];
    if (b > 26 && b < 30) return a % 4 ? "#ffc861" : STEEL[1];
    const facet = (a + b) % 6 === 0 || (a - b + 96) % 6 === 0 ? 0.16 : 0;
    return shade(STEEL, 0.6 - (a - 24) / 50 - (b - 24) / 44 - facet, a, b);
  });
  ctx.drawImage(sphere, x - 24, y - 188);

  for (let i = 0; i < 72; i++) {
    const half = i > 44 ? 2 : i > 20 ? 1 : 0;
    const color = i % 18 < 9 ? "#d8433b" : "#f5f8fc";
    pen(color, x - half, y - 258 + i, half * 2 || 1);
  }
  pen("#8b97b4", x - 16, y - 8, 32, 9);
  pen("#d3dcea", x - 16, y - 8, 32, 2);
}

/** A newspaper kiosk with a striped awning. */
export function kiosk({ pen, x, y, winter }: DrawContext) {
  pen("#26396e", x - 26, y - 40, 54, 41);
  pen("#33508f", x - 26, y - 40, 40, 41);
  pen("#ffdf96", x - 21, y - 35, 42, 17);
  pen("#f7bd5e", x - 21, y - 24, 42, 6);
  const goods = ["#c4254f", "#ffffff", "#3f8f6a", "#f0b53a"];
  for (let i = 0; i < 8; i++) {
    pen(goods[i % 4], x - 19 + i * 5, y - 27, 4, 7);
    pen("#1c2a4a", x - 18 + i * 5, y - 25, 2);
  }
  pen("#1c2a4a", x - 23, y - 18, 46, 2);

  const covers = ["#7fbdf0", "#f3a6c4", "#a9cc5c", "#f0b53a"];
  covers.forEach((cover, i) => {
    pen("#ffffff", x - 21 + i * 11, y - 13, 9, 11);
    pen(cover, x - 20 + i * 11, y - 12, 7, 4);
    pen("#8b97b4", x - 20 + i * 11, y - 6, 7);
    pen("#8b97b4", x - 20 + i * 11, y - 4, 5);
  });

  for (let i = 0; i < 10; i++) {
    const shadow = i % 2 ? "#c9d3e3" : "#96213e";
    pen(i % 2 ? "#f5f8fc" : "#d23a55", x - 31 + i * 6, y - 50, 6, 10);
    pen(shadow, x - 31 + i * 6, y - 42, 6, 3);
    pen(shadow, x - 30 + i * 6, y - 39, 4);
  }
  if (winter) {
    pen("#ffffff", x - 32, y - 53, 62, 4);
    pen("#d5e0f0", x - 32, y - 49, 62);
  }
}
