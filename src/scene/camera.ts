import { lerp } from "./pixels.ts";

/** How the world lies on the stage. All sizes are in CSS pixels. */
export interface View {
  /** Height of the stage. */
  height: number;
  /** Size of one art pixel. */
  scale: number;
  /** Distance of the hiker from the left edge. */
  hiker: number;
  /** Distance of the average ground from the top. */
  ground: number;
}

export interface Screen {
  width: number;
  /** Final height of the stage: of the window or of the strip. */
  height: number;
  windowHeight: number;
  /** Device pixels in one CSS pixel. */
  density: number;
}

/** Below this width the world is drawn for a phone. */
const NARROW = 700;
/** On a reading page the camera steps back this far. */
const STEP_BACK = 0.75;
/** The painted world ends beyond this many art pixels. */
const WIDEST_VIEW = 1280;

export const isNarrow = (width: number) => width < NARROW;

/** Size of an art pixel when the world fills the screen. */
export const worldScale = ({ width, windowHeight }: Screen) =>
  isNarrow(width)
    ? 2
    : Math.max(2, Math.min(5, Math.round(windowHeight / 430)));

/**
 * Size of an art pixel in the strip. It covers whole device pixels, or the
 * dithering would show stripes; where no such size fits, the camera stays.
 */
export function stripScale(screen: Screen) {
  const near = worldScale(screen);
  const wanted = Math.round(near * STEP_BACK * screen.density);
  const smallest = Math.ceil((screen.width / WIDEST_VIEW) * screen.density);
  return Math.min(near, Math.max(wanted, smallest) / screen.density);
}

/** The view at rest, with the hiker and the ground on whole art pixels. */
export function viewOf(screen: Screen, strip: boolean): View {
  const narrow = isNarrow(screen.width);
  const scale = strip ? stripScale(screen) : worldScale(screen);
  const w = Math.ceil(screen.width / scale);
  const h = Math.ceil(screen.height / scale);
  const below = strip ? 34 : narrow ? 104 : 72;
  return {
    height: screen.height,
    scale,
    hiker: Math.round(w * (strip || narrow ? 0.5 : 0.62)) * scale,
    ground: (h - below) * scale,
  };
}

/** The view on the way from `a` (`t` = 0) to `b` (`t` = 1). */
export const between = (a: View, b: View, t: number): View => ({
  height: lerp(a.height, b.height, t),
  scale: lerp(a.scale, b.scale, t),
  hiker: lerp(a.hiker, b.hiker, t),
  ground: lerp(a.ground, b.ground, t),
});
