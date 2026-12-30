import { SEASON_PALETTE } from "@scene/palettes";
import { hash, type Pen } from "@scene/pixels";
import type { Frame } from "@scene/render";

const wrap = (v: number, size: number) => ((v % size) + size) % size;

/**
 * Snow, rain and fireflies fill a box of the world that is larger than any
 * screen. Its size never changes, so nothing jumps when the camera moves.
 */
const BOX_WIDTH = 1700;
const BOX_HEIGHT = 700;
/** The box reaches this far below the average ground. */
const BOX_BELOW = 110;

/** Snow, petals or leaves. Summer has clear air. */
export function drawFalling(frame: Frame) {
  const { pen, w, h, time, season, cameraX, ground } = frame;
  const { leaf } = SEASON_PALETTE[season];
  if (season === "summer") return;
  const onScreen = leaf ? 30 : Math.min(190, (w * h) / 900);
  const count = onScreen * ((BOX_WIDTH * BOX_HEIGHT) / (w * h));
  const top = ground + BOX_BELOW - BOX_HEIGHT;
  for (let i = 0; i < count; i++) {
    const speed = 26 + (i % 5) * 7;
    const y = top + ((hash(i, 12) * BOX_HEIGHT + time / speed) % BOX_HEIGHT);
    const sway = Math.sin(time / 900 + i) * 7;
    const worldX = hash(i, 13) * BOX_WIDTH + sway + time / 70;
    const x = wrap(worldX - cameraX, BOX_WIDTH);
    if (x > w || y < 0 || y > h) continue;
    if (leaf) {
      pen(leaf[2 + (i % 3)], x, y, 2);
    } else {
      const size = i % 7 === 0 ? 2 : 1;
      pen("#ffffff", x, y, size, size);
    }
  }
}

export function drawRain({ ctx, w, time, light, ground, cameraX }: Frame) {
  ctx.fillStyle = light.sun < 0 ? "#8fa0d0aa" : "#e3ebf6aa";
  const bottom = ground + 8;
  const count = BOX_WIDTH * 0.55 * (BOX_HEIGHT / bottom);
  for (let i = 0; i < count; i++) {
    const speed = 0.42 + hash(i, 8) * 0.2;
    const fallen = (hash(i, 7) * BOX_HEIGHT + time * speed) % BOX_HEIGHT;
    const y = bottom - BOX_HEIGHT + fallen;
    const worldX = hash(i, 9) * BOX_WIDTH - fallen * 0.16;
    const x = Math.round(wrap(worldX - cameraX, BOX_WIDTH));
    if (x > w || y < -6) continue;
    ctx.fillRect(x, Math.round(y), 1, 6);
    if (y > ground - 3) {
      ctx.fillRect(x - 1, ground + 3 + Math.floor(hash(i, 3) * 9), 3, 1);
    }
  }
}

export function drawFireflies({ ctx, pen, w, time, ground, cameraX }: Frame) {
  const count = 26 * (BOX_WIDTH / (w + 40));
  for (let i = 0; i < count; i++) {
    if (Math.sin(time / 500 + i * 3) <= 0) continue;
    const drift = Math.sin(time / 1700 + i) * 18;
    const x = wrap(hash(i, 90) * BOX_WIDTH - cameraX + drift, BOX_WIDTH);
    if (x > w) continue;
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
