const WHEEL_DISTANCE = 90;
/** One wheel gesture ends after this pause, in milliseconds. */
const WHEEL_PAUSE = 200;
const SWIPE_DISTANCE = 45;

/** Calls `step` for arrow keys and for sideways wheel gestures and swipes. */
export function onWalkGesture(step: (direction: 1 | -1) => void) {
  addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    // Alt+Left goes back, and a slider needs its arrow keys.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if ((event.target as Element).closest?.("input, select, textarea")) return;
    step(event.key === "ArrowRight" ? 1 : -1);
  });

  let travelled = 0;
  let stepped = false;
  let lastWheel = 0;
  addEventListener(
    "wheel",
    (event) => {
      // Ctrl+wheel zooms, and the card scrolls by itself.
      if (event.ctrlKey) return;
      if ((event.target as Element).closest("#card, #controls")) return;
      if (event.timeStamp - lastWheel > WHEEL_PAUSE) {
        travelled = 0;
        stepped = false;
      }
      lastWheel = event.timeStamp;
      // Down and up scroll the page.
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        travelled += event.deltaX;
      }
      if (stepped || Math.abs(travelled) < WHEEL_DISTANCE) return;
      stepped = true;
      step(travelled > 0 ? 1 : -1);
    },
    { passive: true }
  );

  let swipeFrom: number | null = null;
  addEventListener("pointerdown", (event) => {
    const target = event.target as Element;
    // A mouse selects the text and clicks the things that cover the stage.
    const overStage =
      event.pointerType === "mouse" ? "#stage" : "#stage, #hello";
    swipeFrom =
      event.isPrimary && target.closest(overStage) ? event.clientX : null;
  });
  addEventListener("pointercancel", () => {
    swipeFrom = null;
  });
  addEventListener("pointerup", (event) => {
    if (swipeFrom === null) return;
    const distance = event.clientX - swipeFrom;
    swipeFrom = null;
    if (Math.abs(distance) > SWIPE_DISTANCE) step(distance < 0 ? 1 : -1);
  });
}
