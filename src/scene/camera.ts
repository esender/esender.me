/** How the world lies on the stage. All sizes are in CSS pixels. */
export interface View {
  /** Size of one art pixel. */
  scale: number;
  /** Distance of the hiker from the left edge. */
  hiker: number;
  /** Distance of the average ground from the top. */
  ground: number;
}

/** The size of the stage. It is as high as the window, also behind a page. */
export interface Screen {
  width: number;
  height: number;
}

/** Below this width the world is drawn for a phone. */
const NARROW = 700;

export const isNarrow = (width: number) => width < NARROW;

/**
 * Size of an art pixel. It is a whole number and the same on every page: at a
 * size in between, some pixels are wider than others and the picture ripples.
 */
export const worldScale = ({ width, height }: Screen) =>
  isNarrow(width) ? 2 : Math.max(2, Math.min(5, Math.round(height / 430)));

/** The view, with the hiker and the ground on whole art pixels. */
export function viewOf(screen: Screen): View {
  const narrow = isNarrow(screen.width);
  const scale = worldScale(screen);
  const w = Math.ceil(screen.width / scale);
  const h = Math.ceil(screen.height / scale);
  // `--soil` in base.css is the part of this that a page cuts off.
  const below = narrow ? 104 : 72;
  return {
    scale,
    hiker: Math.round(w * (narrow ? 0.5 : 0.62)) * scale,
    ground: (h - below) * scale,
  };
}
