import { halo, type Light, type LitLayers, relight } from "@scene/light";
import { SEASON_PALETTE, SOIL } from "@scene/palettes";
import {
  clamp,
  contextOf,
  createCanvas,
  hash,
  lerp,
  mix,
  type Pen,
} from "@scene/pixels";
import { OBJECTS, objectX } from "@scene/places";
import { SPOTS, type SpotId, spotOutline } from "@scene/spots";
import { nightProgress, SUN } from "@scene/sun";
import {
  BASE,
  groundAt,
  isLake,
  LAKE_LEFT,
  LAKE_RIGHT,
  SILHOUETTE_HEIGHT,
  STREET_LAMPS,
  STRIP_HEIGHT,
  STRIP_LEFT,
  toStrip,
} from "@scene/terrain";
import type { Layers, Ramp, Season } from "@scene/types";
import { drawFalling, drawFireflies, drawRain } from "@scene/weather";
import { HIKER_BOX, hiker } from "./sprites/hiker";
import { skyImage } from "./sprites/landscape";
import { moonImage, sunImage } from "./sprites/sky";

/** One frame. All sizes are in art pixels, `time` in milliseconds. */
export interface Frame {
  ctx: CanvasRenderingContext2D;
  pen: Pen;
  w: number;
  h: number;
  time: number;
  season: Season;
  hour: number;
  rain: boolean;
  light: Light;
  layers: Layers;
  lit: LitLayers;
  /** 0 fills the screen, 1 is the low strip on top of reading pages. */
  fold: number;
  narrow: boolean;
  /** 1 in the world; smaller when the camera has stepped back. */
  zoom: number;
  /** World x of the left edge of the screen. */
  cameraX: number;
  /** Screen y of the average ground. */
  ground: number;
  hikerX: number;
  /** -1 walks left, 1 walks right, 0 stands. */
  walking: -1 | 0 | 1;
  /** The things to click are marked. */
  spots: boolean;
  /** The one under the mouse, focused or open. */
  hotSpot: SpotId | null;
}

/** Screen y of the ground at a world x. */
const groundY = ({ ground }: Frame, x: number) =>
  Math.round(groundAt(x)) + ground - BASE;

export function drawFrame(frame: Frame) {
  const { light, rain, season } = frame;
  drawSky(frame);
  drawBackground(frame);
  drawMain(frame);
  drawWindows(frame);
  if (light.sun > 0.02 && !rain) drawShadows(frame);
  if (rain) drawPuddles(frame);
  drawLake(frame);
  drawSmoke(frame);
  drawOffice(frame);
  drawHiker(frame);
  if (light.lamps > 0) drawGlow(frame);
  if (frame.spots) drawSpots(frame);
  const warmNight = season === "summer" || season === "spring";
  if (light.night > 0.5 && warmNight && !rain) drawFireflies(frame);
  if (rain) drawRain(frame);
  else drawFalling(frame);
}

let sunSprite: OffscreenCanvas | undefined;
let moonSprite: OffscreenCanvas | undefined;

/** The dithering repeats after four pixels, so a narrow piece is enough. */
const SKY_TILE = 4;
let skyTile: { sky: Ramp; image: OffscreenCanvas } | undefined;

/** Fills the sky from the top to the horizon; cheap at any new height. */
function fillSky({ ctx, pen, w, h, lit: { sky }, ground }: Frame) {
  const height = Math.max(60, Math.round(ground * 0.88));
  if (skyTile?.sky !== sky || skyTile.image.height !== height) {
    skyTile = { sky, image: skyImage(SKY_TILE, height, sky) };
  }
  pen(sky[4], 0, 0, w, h);
  const pattern = ctx.createPattern(skyTile.image, "repeat");
  if (!pattern) return;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, height);
}

/**
 * The sky is so far away that a camera step does not move it sideways: what
 * was at this part of the width stays there, only smaller.
 */
function drawSky(frame: Frame) {
  const { ctx, w, time, season, hour, rain, light, lit } = frame;
  const { ground, narrow, fold, zoom, cameraX } = frame;
  fillSky(frame);
  if (!rain) {
    if (light.night > 0.2) drawStars(frame);
    if (light.sun > -0.2) {
      const { sunrise, sunset } = SUN[season];
      const progress = clamp((hour - sunrise) / (sunset - sunrise));
      const x = Math.round(w * (0.3 + progress * 0.66));
      const y = sunY(frame);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.35 + light.golden * 0.5;
      const color = light.golden > 0.4 ? "#ff9a50" : "#ffe9b0";
      ctx.drawImage(halo(150, color), x - 150, y - 150);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      sunSprite ??= sunImage();
      ctx.drawImage(sunSprite, x - 14, y - 14);
    }
    if (light.sun < 0) {
      const progress = nightProgress(season, hour);
      const x = Math.round(w * (0.36 + progress * 0.56));
      const height = 0.62 - Math.sin(Math.PI * progress) * 0.42;
      const y = Math.round(ground * height);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.5 * light.night;
      ctx.drawImage(halo(70, "#8fa4ff"), x - 70, y - 70);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = clamp(light.night * 1.6);
      moonSprite ??= moonImage();
      ctx.drawImage(moonSprite, x - 13, y - 13);
      ctx.globalAlpha = 1;
    }
  }

  const span = w * zoom + 260;
  for (let i = 0; i < (rain ? 9 : 5); i++) {
    const drift = i * (rain ? 120 : 230) + time / 260 - cameraX * 0.05;
    const centre = (((drift % span) + span) % span) - 65;
    const y =
      Math.round(lerp(30, 10, fold)) + ((i * 43) % (narrow ? 150 : 110));
    const cloud = lit.clouds[i % lit.clouds.length];
    ctx.drawImage(cloud, Math.round(centre / zoom) - 65, y);
  }
}

const sunY = ({ ground, light }: Frame) =>
  Math.round(ground * 0.74 - Math.max(-0.2, light.sun) * ground * 0.62);

/** Stars stand still; the rising ground hides the lower ones. */
function drawStars({ pen, w, time, light, ground, zoom }: Frame) {
  for (let i = 0; i < 170; i++) {
    const y = (hash(i, 2) * 330) / zoom;
    if (hash(i, 5) >= light.night || y > ground * 0.62) continue;
    const twinkle = Math.sin(time / 700 + i * 2.1) > 0.75;
    const color = twinkle ? "#ffffff" : i % 5 ? "#8f9cd0" : "#dfe5ff";
    const size = i % 23 === 0 ? 2 : 1;
    pen(color, hash(i, 1) * w, y, size);
  }
}

function drawBackground({ ctx, lit, cameraX, ground }: Frame) {
  ctx.drawImage(lit.far, Math.round(-cameraX * 0.1 - 90), ground - 292);
  ctx.drawImage(lit.hills, Math.round(-cameraX * 0.38 - 420), ground - 158);
}

/** Draws the visible part of a layer that is as large as the main strip. */
function putStrip(
  { ctx, w, cameraX, ground }: Frame,
  layer: CanvasImageSource
) {
  const left = cameraX - STRIP_LEFT;
  const y = ground - BASE;
  ctx.drawImage(layer, left, 0, w, STRIP_HEIGHT, 0, y, w, STRIP_HEIGHT);
}

function drawMain(frame: Frame) {
  const { pen, w, h, lit, ground } = frame;
  putStrip(frame, lit.main);
  const bottom = ground - BASE + STRIP_HEIGHT;
  if (bottom < h) pen(SOIL[0], 0, bottom, w, h);
}

function drawWindows(frame: Frame) {
  const { ctx, light, layers } = frame;
  light.windows.forEach((on, group) => {
    if (on < 1) {
      ctx.globalAlpha = (1 - on) * (light.sun < 0 ? 0.35 : 1);
      putStrip(frame, layers.glass[group]);
    }
    if (on > 0) {
      ctx.globalAlpha = on;
      putStrip(frame, layers.glowing[group]);
    }
  });
  ctx.globalAlpha = 1;
}

/** Leans the silhouette of the strip over the ground, away from the sun. */
function drawShadows(frame: Frame) {
  const { ctx, w, season, hour, light, layers, cameraX, ground } = frame;
  const { sunrise, sunset } = SUN[season];
  const progress = clamp((hour - sunrise) / (sunset - sunrise));
  const sunX = Math.round(w * (0.3 + progress * 0.66));
  const side = clamp(((frame.hikerX - cameraX - sunX) / w) * 5, -2.4, 2.4);
  const lean = side * (1.25 - light.sun) * 0.6;
  const foot = SILHOUETTE_HEIGHT - 4;

  ctx.save();
  ctx.beginPath();
  for (let x = 0; x < w; x += 4) {
    if (isLake(x + cameraX)) continue;
    ctx.rect(x, groundY(frame, x + cameraX) + 2, 4, 17);
  }
  ctx.clip();
  ctx.globalAlpha = 0.42 * clamp(light.sun / 0.1);
  ctx.imageSmoothingEnabled = false;
  const left = STRIP_LEFT - cameraX + lean * foot;
  ctx.setTransform(1, 0, -lean, -0.12, left, ground + 1 + 0.12 * foot);
  ctx.drawImage(layers.silhouette, 0, 0);
  ctx.restore();
}

/** Wet ground mirrors what stands on it, row by row. */
function drawPuddles(frame: Frame) {
  const { ctx, w, time, cameraX } = frame;
  for (let row = 0; row < 13; row++) {
    const ripple = Math.round(Math.sin(row / 1.7 + time / 240));
    ctx.globalAlpha = 0.5 - row * 0.025;
    for (let i = 0; i < 26; i++) {
      const worldX = STRIP_LEFT + i * 150 + hash(i, 60) * 80;
      const width = 46 + hash(i, 61) * 70;
      const x = worldX - cameraX;
      if (x > w || x + width < 0) continue;
      if (isLake(worldX) || isLake(worldX + width)) continue;
      const left = Math.max(0, x + row * 0.8);
      const visible = Math.min(w, x + width - row * 0.8) - left;
      if (visible <= 1) continue;
      const y = groundY(frame, worldX + width / 2);
      const from = Math.max(0, y - 6 - row * 5);
      const to = y + 4 + row;
      ctx.drawImage(
        ctx.canvas,
        left,
        from,
        visible,
        1,
        left + ripple,
        to,
        visible,
        1
      );
    }
  }
  ctx.globalAlpha = 1;
}

function drawLake(frame: Frame) {
  const { ctx, pen, w, h, time, season, light, lit, cameraX, ground } = frame;
  const { sea } = SEASON_PALETTE[season];
  const left = LAKE_LEFT + 1 - cameraX;
  const right = LAKE_RIGHT - 1 - cameraX;
  if (left >= w || right <= 0) return;

  const from = Math.max(0, left);
  const to = Math.min(w, right);
  const width = to - from;
  const top = ground + 5;
  for (let row = 0; row < h - top; row++) {
    const wave = Math.sin(row / 2.1 + time / 520) * (0.6 + row / 26);
    const source = Math.max(0, top - 6 - row * 1.5);
    const x = from + Math.round(wave);
    ctx.drawImage(ctx.canvas, from, source, width, 1, x, top + row, width, 1);
  }
  ctx.fillStyle = `${mix(sea[0], "#0a1230", light.night * 0.7)}66`;
  ctx.fillRect(from, top, width, h);

  let glint = light.golden > 0.4 ? "#ffd9a0" : sea[3];
  if (light.sun < 0) glint = "#8fa4e0";
  for (let i = 0; i < 60; i++) {
    const x = left + hash(i, 40) * 318;
    const y = top + 2 + hash(i, 41) * (h - top);
    const visible = (Math.floor(time / 380) + i) % 5 < 3;
    if (visible && x > from && x < to - 9) pen(glint, x, y, 3 + (i % 6));
  }

  // The pier and both banks stand in front of the water.
  const redraw = (x: number, up: number, width: number, height: number) =>
    ctx.drawImage(
      lit.main,
      toStrip(x),
      BASE - up,
      width,
      height,
      x - cameraX,
      ground - up,
      width,
      height
    );
  redraw(LAKE_LEFT - 5, 1, 132, 30);
  if (left > 0) redraw(LAKE_LEFT - 5, 0, 6, 92);
  if (right < w) redraw(LAKE_RIGHT - 1, 4, 8, 96);
}

/** Smoke from the chimney of the cabin. */
function drawSmoke({ pen, w, time, lit, cameraX, ground }: Frame) {
  const x = objectX(OBJECTS.cabin) + 25 - cameraX;
  if (x <= -60 || x >= w + 60) return;
  const shadow = mix(lit.color, "#8c93b0", 0.5);
  for (let i = 0; i < 9; i++) {
    const age = ((time / 1000 + i * 0.62) % 5.6) / 5.6;
    const size = Math.round(2 + age * 7);
    pen(
      mix(age < 0.4 ? "#c9d0e0" : "#dfe4ee", shadow, 0.55),
      x + Math.sin(age * 6 + i) * 4 + age * 16,
      ground - 104 - age * 62,
      size,
      Math.max(1, size - 2)
    );
  }
}

/** One window behind the hiker is lit at every hour: somebody is at work. */
function drawOffice({ ctx, pen, cameraX, ground }: Frame) {
  const x = SPOTS.window.x - cameraX;
  const y = SPOTS.window.y + ground - BASE;
  pen("#ffcf70", x + 1, y + 1, 11, 17);
  pen("#ffe9a8", x + 1, y + 1, 11, 5);
  pen("#fff4e0", x + 6, y + 1, 1, 17);
  pen("#fff4e0", x + 1, y + 6, 11);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.5;
  ctx.drawImage(halo(26, "#ffb858"), x + 6 - 26, y + 9 - 26);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}

/** Outlines that breathe slowly show what can be clicked. */
function drawSpots(frame: Frame) {
  const { ctx, time, season, light, cameraX, ground, hotSpot } = frame;
  const top = ground - BASE;
  (Object.keys(SPOTS) as SpotId[]).forEach((id, i) => {
    const outline = spotOutline(id, season === "winter");
    const hot = id === hotSpot;
    ctx.globalAlpha = hot ? 1 : 0.7 + 0.3 * Math.sin(time / 420 - i * 0.9);
    const left = outline.x - cameraX;
    ctx.drawImage(outline.image, left, outline.y + top);
    if (hot || light.sun > 0.1) {
      // Thicker by day, when the world is bright, and as an answer to the mouse.
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
      ]) {
        ctx.drawImage(outline.image, left + dx, outline.y + top + dy);
      }
    }
  });
  ctx.globalAlpha = 1;
}

let hikerSprite: OffscreenCanvas | undefined;

function drawHiker(frame: Frame) {
  const { ctx, pen, time, light, lit, hikerX, cameraX, walking } = frame;
  const x = Math.round(hikerX - cameraX);
  const y = groundY(frame, hikerX) + 2;
  hikerSprite ??= createCanvas(HIKER_BOX.width, HIKER_BOX.height);
  const sprite = contextOf(hikerSprite);
  sprite.clearRect(0, 0, HIKER_BOX.width, HIKER_BOX.height);
  hiker(sprite, walking ? Math.floor(time / 95) : -1, walking < 0);
  pen("#0c123055", x - 9, y, 19, 2);
  const color = mix(lit.color, "#ffffff", light.lamps * 0.35);
  ctx.drawImage(
    relight(hikerSprite, color),
    x - HIKER_BOX.footX,
    y + 1 - HIKER_BOX.footY
  );
}

/** Lamps, windows, the campfire and the torch of the hiker. */
function drawGlow(frame: Frame) {
  const { ctx, w, time, light, cameraX, hikerX, walking } = frame;
  const glow = (worldX: number, up: number, radius: number, color: string) => {
    const x = Math.round(worldX - cameraX);
    if (x <= -90 || x >= w + 90) return;
    const y = groundY(frame, worldX) - up;
    ctx.drawImage(halo(radius, color), x - radius, y - radius);
  };
  const LAMP = "#ffb858";
  const strength = light.lamps * (0.35 + light.night * 0.65);

  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = strength;
  for (const x of STREET_LAMPS) {
    glow(x, 43, 58, LAMP);
    glow(x, 2, 40, LAMP);
  }
  glow(objectX(OBJECTS.kiosk), 30, 60, LAMP);
  glow(objectX(OBJECTS.workshop) + 18, 25, 64, LAMP);
  glow(objectX(OBJECTS.cabin) - 20, 27, 72, LAMP);

  const flicker = 0.8 + Math.sin(time / 90) * 0.1 + Math.sin(time / 37) * 0.08;
  ctx.globalAlpha = strength * flicker;
  glow(objectX(OBJECTS.tent) + 58, 8, 78, "#ff8a3c");

  if (light.night > 0.3) {
    const x = Math.round(hikerX - cameraX);
    const y = groundY(frame, hikerX) - 34;
    const reach = walking < 0 ? -120 : 120;
    const beam = ctx.createLinearGradient(x, 0, x + reach, 0);
    beam.addColorStop(0, "#ffeeb0aa");
    beam.addColorStop(1, "#ffeeb000");
    ctx.globalAlpha = light.lamps * light.night * 0.8;
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x + reach / 30, y);
    ctx.lineTo(x + reach, y - 14);
    ctx.lineTo(x + reach, y + 42);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}
