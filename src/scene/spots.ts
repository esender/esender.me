import { contextOf, createCanvas, memo, penOn, tint } from "@scene/pixels";
import { OBJECTS, objectX } from "@scene/places";
import { BASE, groundAt } from "@scene/terrain";
import { HIKER_BOX, hiker } from "./sprites/hiker";

/** Things in the city that tell something when they are clicked. */
export type SpotId = "tvTower" | "kiosk" | "window" | "hiker";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const groundOf = (x: number) => Math.round(groundAt(x));
const tower = objectX(OBJECTS.tvTower);
const kiosk = objectX(OBJECTS.kiosk);

/** Where each spot is, in world art pixels. */
export const SPOTS: Record<SpotId, Box> = {
  tvTower: { x: tower - 25, y: groundOf(tower) - 258, w: 50, h: 260 },
  kiosk: { x: kiosk - 32, y: groundOf(kiosk) - 52, w: 62, h: 54 },
  // The upper right window of the house behind the hiker.
  window: { x: 20, y: BASE - 75, w: 14, h: 20 },
  hiker: { x: -14, y: groundOf(0) - 42, w: 24, h: 46 },
};

/** The `on` colour of the interface. */
const OUTLINE = "#ffd75e";
const outlines = memo<OffscreenCanvas>();

/** The edge around a picture, one art pixel wide. */
function outlineOf(source: OffscreenCanvas) {
  const canvas = createCanvas(source.width, source.height);
  const ctx = contextOf(canvas);
  const shape = tint(source, OUTLINE);
  for (const [x, y] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    ctx.drawImage(shape, x, y);
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.drawImage(source, 0, 0);
  return canvas;
}

/** An outline and the world point of its upper left corner. */
export function spotOutline(id: SpotId, winter: boolean) {
  if (id === "window") {
    const { x, y, w, h } = SPOTS.window;
    const image = outlines("window", () => {
      const canvas = createCanvas(w + 4, h + 4);
      const pen = penOn(contextOf(canvas));
      pen("#ffffff", 2, 2, w, h);
      return outlineOf(canvas);
    });
    return { image, x: x - 2, y: y - 2 };
  }
  if (id === "hiker") {
    const image = outlines("hiker", () => {
      const canvas = createCanvas(HIKER_BOX.width, HIKER_BOX.height);
      hiker(contextOf(canvas), -1, false);
      return outlineOf(canvas);
    });
    return {
      image,
      x: -HIKER_BOX.footX,
      y: groundOf(0) + 3 - HIKER_BOX.footY,
    };
  }
  const object = OBJECTS[id];
  const x = objectX(object);
  const image = outlines(`${id} ${winter}`, () => {
    const canvas = createCanvas(80, 270);
    const ctx = contextOf(canvas);
    object.draw({ ctx, pen: penOn(ctx), x: 40, y: 265, winter });
    return outlineOf(canvas);
  });
  return { image, x: x - 40, y: groundOf(x) + 1 - 265 };
}
