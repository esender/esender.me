/** Where a mark and its bubble go. Pure, so that plain Node can test it. */

/** The nav ends here, in CSS pixels. Nothing floats above it. */
export const NAV_BOTTOM = 76;

/** Space between a bubble and the side of the screen. */
const MARGIN = 8;
/** Space between a mark and the side of the screen. */
const MARK_MARGIN = 24;
/** Space between a bubble and its thing, with room for the tail. */
const GAP = 18;

const between = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

/** The middle of a thing, or the nearest point that is on the screen. */
export const markX = (box: { x: number; width: number }, screenWidth: number) =>
  between(box.x + box.width / 2, MARK_MARGIN, screenWidth - MARK_MARGIN);

/** The corner of a bubble above a thing, and where its tail starts. */
export function bubbleAt(
  mark: number,
  thingTop: number,
  bubble: { width: number; height: number },
  screenWidth: number
) {
  const rightmost = Math.max(MARGIN, screenWidth - bubble.width - MARGIN);
  const left = Math.round(between(mark - bubble.width / 2, MARGIN, rightmost));
  const top = Math.max(NAV_BOTTOM, thingTop - bubble.height - GAP);
  return { left, top: Math.round(top), tail: Math.round(mark - left) };
}
