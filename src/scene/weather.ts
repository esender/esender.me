import { SEASON_PALETTE } from "@scene/palettes";
import { hash, type Pen } from "@scene/pixels";
import type { Frame } from "@scene/render";

const wrap = (v: number, size: number) => ((v % size) + size) % size;

/** Snow, petals or leaves. Summer has clear air. */
export function drawFalling({ pen, w, h, time, season, cameraX }: Frame) {
  const { leaf } = SEASON_PALETTE[season];
  if (season === "summer") return;
  const count = leaf ? 30 : Math.min(190, (w * h) / 900);
  for (let i = 0; i < count; i++) {
    const speed = 26 + (i % 5) * 7;
    const y = (i * 53 + time / speed) % h;
    const sway = Math.sin(time / 900 + i) * 7;
    const x = wrap(i * 97 + sway + time / 70 - cameraX, w);
    if (leaf) {
      pen(leaf[2 + (i % 3)], x, y, 2);
    } else {
      const size = i % 7 === 0 ? 2 : 1;
      pen("#ffffff", x, y, size, size);
    }
  }
}

export function drawRain({ ctx, w, h, time, light, ground, cameraX }: Frame) {
  ctx.fillStyle = light.sun < 0 ? "#8fa0d0aa" : "#e3ebf6aa";
  for (let i = 0; i < w * 0.55; i++) {
    const speed = 0.42 + hash(i, 8) * 0.2;
    const y = (hash(i, 7) * h + time * speed) % (ground + 8);
    const x = Math.round(wrap(hash(i, 9) * w - y * 0.16 - cameraX, w));
    ctx.fillRect(x, Math.round(y), 1, 6);
    if (y > ground - 3) {
      ctx.fillRect(x - 1, ground + 3 + Math.floor(hash(i, 3) * 9), 3, 1);
    }
  }
}

export function drawFireflies({ ctx, pen, w, time, ground, cameraX }: Frame) {
  for (let i = 0; i < 26; i++) {
    if (Math.sin(time / 500 + i * 3) <= 0) continue;
    const drift = Math.sin(time / 1700 + i) * 18;
    const x = wrap(hash(i, 90) * 900 - cameraX + drift, w + 40);
    const y = ground - 8 - hash(i, 91) * 70 + Math.sin(time / 1100 + i * 2) * 8;
    glowDot(pen, ctx, x, y);
  }
}

function glowDot(pen: Pen, ctx: Frame["ctx"], x: number, y: number) {
  pen("#eaff8a", x, y);
  ctx.globalAlpha = 0.35;
  pen("#eaff8a", x - 1, y - 1, 3, 3);
  ctx.globalAlpha = 1;
}
