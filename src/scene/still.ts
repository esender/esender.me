import { DAY_SKY } from "@scene/palettes";
import { contextOf, createCanvas } from "@scene/pixels";
import { BASE, placeX, STRIP_HEIGHT, toStrip } from "@scene/terrain";
import type { Layers, PlaceId, Season } from "@scene/types";
import { skyImage } from "./sprites/landscape";

export const STILL_WIDTH = 240;
export const STILL_HEIGHT = 150;
const GROUND = 128;

/** A small daytime picture of a place, for entries without a photo. */
export function drawStill(
  canvas: HTMLCanvasElement,
  layers: Layers,
  season: Season,
  place: PlaceId,
  offset: number
) {
  const picture = createCanvas(STILL_WIDTH, STILL_HEIGHT);
  const ctx = contextOf(picture);
  const left = placeX(place) + offset - STILL_WIDTH / 2;
  ctx.drawImage(skyImage(STILL_WIDTH, STILL_HEIGHT, DAY_SKY[season]), 0, 0);
  ctx.drawImage(layers.far, Math.round(-left * 0.1 - 90), GROUND - 230);
  ctx.drawImage(layers.hills, Math.round(-left * 0.38 - 420), GROUND - 140);
  for (const layer of [layers.main, ...layers.glass]) {
    ctx.drawImage(
      layer,
      toStrip(left),
      0,
      STILL_WIDTH,
      STRIP_HEIGHT,
      0,
      GROUND - BASE,
      STILL_WIDTH,
      STRIP_HEIGHT
    );
  }
  canvas.width = STILL_WIDTH;
  canvas.height = STILL_HEIGHT;
  canvas.getContext("2d")?.drawImage(picture, 0, 0);
}
