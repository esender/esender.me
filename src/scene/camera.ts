import { lerp } from "./pixels.ts";

/** How the world lies on the stage when it is open. Sizes are in CSS pixels. */
export interface View {
  /** Size of one art pixel. */
  scale: number;
  /** Distance of the hiker from the left edge. */
  hiker: number;
  /** Distance of the average ground from the top. */
  ground: number;
  /** The strip shows this size of the picture; 1 when the camera stays. */
  zoom: number;
  /** Art pixels beyond the left and right edge, for when the camera is back. */
  left: number;
  right: number;
}

/** The size of the stage. It is as high as the window, also behind a page. */
export interface Screen {
  width: number;
  height: number;
  /** Device pixels in one CSS pixel. */
  density: number;
}

/** Below this width the world is drawn for a phone. */
const NARROW = 700;
/** Wanted size of an art pixel in the strip. */
const STRIP_SCALE = 1.5;
/** The painted world ends beyond this many art pixels. */
const WIDEST_VIEW = 1220;

export const isNarrow = (width: number) => width < NARROW;

/** Size of an art pixel when the world fills the screen. */
export const worldScale = ({ width, height }: Screen) =>
  isNarrow(width) ? 2 : Math.max(2, Math.min(5, Math.round(height / 430)));

/**
 * Size of an art pixel in the strip. It covers whole device pixels, or some
 * would be wider than others. On a phone the nav needs the room: round down.
 */
export function stripScale(screen: Screen) {
  const { width, density } = screen;
  const wanted = isNarrow(width)
    ? Math.max(1, Math.floor((STRIP_SCALE + 0.05) * density))
    : Math.ceil(STRIP_SCALE * density);
  const smallest = Math.ceil((width / WIDEST_VIEW) * density);
  return Math.min(worldScale(screen), Math.max(wanted, smallest) / density);
}

/** The view, with the hiker and the ground on whole art pixels. */
export function viewOf(screen: Screen): View {
  const narrow = isNarrow(screen.width);
  const scale = worldScale(screen);
  const w = Math.ceil(screen.width / scale);
  const h = Math.ceil(screen.height / scale);
  const hiker = Math.round(w * (narrow ? 0.5 : 0.62));
  const zoom = stripScale(screen) / scale;
  const beyond = 1 / zoom - 1;
  return {
    scale,
    hiker: hiker * scale,
    ground: (h - (narrow ? 104 : 72)) * scale,
    zoom,
    left: Math.ceil(hiker * beyond),
    right: Math.ceil((w - hiker) * beyond),
  };
}

/**
 * Where the picture lies while the stage folds (`fold` from 0 to 1). The
 * hiker stays where they are; `stripGround` is their ground in the strip.
 */
export function placeOf(view: View, fold: number, stripGround: number) {
  const zoom = lerp(1, view.zoom, fold);
  return {
    zoom,
    x: view.hiker - (view.hiker + view.left * view.scale) * zoom,
    y: lerp(view.ground, stripGround, fold) - view.ground * zoom,
  };
}
