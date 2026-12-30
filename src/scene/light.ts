import { DAWN_SKY, DAY_SKY, DUSK_SKY, NIGHT_SKY } from "@scene/palettes";
import { clamp, contextOf, createCanvas, memo, mix } from "@scene/pixels";
import { elevation, SUN } from "@scene/sun";
import type { Layers, Ramp, Season } from "@scene/types";
import { drawWindows } from "@scene/windows";
import { CLOUD_COUNT, cloud } from "./sprites/sky";

export interface Light {
  /** Height of the sun, see `elevation`. */
  sun: number;
  /** 0 at night, 1 in full daylight. */
  day: number;
  /** 0 by day, 1 in the middle of the night. */
  night: number;
  /** Strength of the low golden sun. */
  golden: number;
  /** Strength of lamps and fires. */
  lamps: number;
  /** How many of the windows in each group are on, 0–1. */
  windows: [number, number, number];
  morning: boolean;
}

/** Everything about the light that follows from the hour. */
export function lightAt(season: Season, hour: number, rain: boolean): Light {
  const sun = elevation(season, hour);
  const { sunrise, sunset } = SUN[season];
  const lamps = clamp((0.2 + (rain ? 0.18 : 0) - sun) / 0.22);
  // Two of the three window groups go to bed, before midnight and after it.
  const late = hour < 5 ? hour + 24 : hour;
  const awake = late < 18 ? 9 : 0;
  return {
    sun,
    day: clamp((sun - 0.12) / 0.4),
    night: clamp(-sun / 0.28),
    golden: clamp(1 - Math.abs(sun - 0.12) / 0.34),
    lamps,
    windows: [
      lamps * clamp(24 - late + awake),
      lamps * clamp(25.5 - late + awake),
      lamps,
    ],
    morning: hour < (sunrise + sunset) / 2 && hour > 2,
  };
}

/** The layers of a season in the colour of the hour. */
export interface LitLayers {
  /** The colours of the sky, from the top to the horizon. */
  sky: Ramp;
  /** The colour of the light itself. */
  color: string;
  /** Its windows are already on or off. */
  main: OffscreenCanvas;
  far: OffscreenCanvas;
  hills: OffscreenCanvas;
  clouds: OffscreenCanvas[];
}

/** Multiplies a picture with the colour of the light. */
export function relight(source: OffscreenCanvas | ImageBitmap, color: string) {
  const canvas = createCanvas(source.width, source.height);
  const ctx = contextOf(canvas);
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  return canvas;
}

/** Relights every layer. Costly: call it only when the light has changed. */
export function lightLayers(
  layers: Layers,
  season: Season,
  { sun, day, night, morning, windows }: Light,
  rain: boolean
): LitLayers {
  const dark = sun < 0;
  const twilight = morning ? DAWN_SKY : DUSK_SKY;
  let sky = twilight.map((color, i) =>
    dark ? mix(color, NIGHT_SKY[i], night) : mix(color, DAY_SKY[season][i], day)
  );
  let color = dark
    ? mix("#a880a6", "#3f4c8c", night)
    : mix(morning ? "#f2c4c4" : "#ffbe92", "#ffffff", day);
  if (rain) {
    const grey = dark ? "#1a2244" : "#8793a8";
    sky = sky.map((c, i) =>
      mix(c, mix(grey, "#c5ccd6", dark ? 0 : i / 6), 0.72)
    );
    color = mix(color, dark ? "#38447a" : "#a3aec4", 0.6);
  }
  let cloudColor = sun < 0.45 ? mix(color, sky[3], 0.5) : color;
  if (rain) cloudColor = mix(color, "#8c94a6", 0.6);

  // Windows have their own light, so they come on top of the coloured walls.
  const main = relight(layers.main, color);
  const glass = dark ? 0.35 : 1;
  drawWindows(
    contextOf(main),
    layers.windows,
    0,
    0,
    (group) => windows[group],
    (group) => (1 - windows[group]) * glass
  );

  return {
    sky,
    color,
    main,
    far: relight(layers.far, mix(color, sky[2], 0.35)),
    hills: relight(layers.hills, mix(color, sky[3], 0.18)),
    clouds: Array.from({ length: CLOUD_COUNT }, (_, i) =>
      relight(cloud(i), cloudColor)
    ),
  };
}

const halos = memo<OffscreenCanvas>();

/** A soft round glow; the only smooth gradient in the scene. */
export const halo = (radius: number, color: string) =>
  halos(`${radius} ${color}`, () => {
    const canvas = createCanvas(radius * 2, radius * 2);
    const ctx = contextOf(canvas);
    const glow = ctx.createRadialGradient(
      radius,
      radius,
      1,
      radius,
      radius,
      radius
    );
    glow.addColorStop(0, `${color}cc`);
    glow.addColorStop(0.25, `${color}55`);
    glow.addColorStop(1, `${color}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  });
