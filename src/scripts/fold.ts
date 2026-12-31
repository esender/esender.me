/**
 * How far the stage has moved up: 0 fills the screen, 1 leaves the strip.
 * CSS cuts the stage off (`Stage.astro`), and the scene moves its canvas.
 */

/** Milliseconds in which the stage folds into the strip, or opens again. */
const FOLD_TIME = 700;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

export function setUpFold(onChange: (fold: number) => void) {
  let fold = 0;
  let motion: { from: number; to: number; start: number } | null = null;

  /** Also needed after a page change, for the new texts and body. */
  function apply() {
    const stage = document.querySelector<HTMLElement>("#stage");
    const texts = document.querySelectorAll<HTMLElement>("#hello, #card");
    for (const element of [stage, ...texts]) {
      element?.style.setProperty("--fold", String(fold));
    }
    stage?.toggleAttribute("data-folding", motion !== null);
    document.body.toggleAttribute("data-folded", fold > 0);
    onChange(fold);
  }

  function tick(time: number) {
    if (!motion) return;
    const { from, to, start } = motion;
    const t = Math.min(1, Math.max(0, (time - start) / FOLD_TIME));
    fold = from + (to - from) * t * t * (3 - 2 * t);
    if (t === 1) motion = null;
    else requestAnimationFrame(tick);
    apply();
  }

  return {
    /** Moves to a state by itself, on the way to another page or section. */
    moveTo(to: number, jump = false) {
      if (jump || calm.matches || to === fold) {
        motion = null;
        fold = to;
      } else {
        if (!motion) requestAnimationFrame(tick);
        motion = { from: fold, to, start: performance.now() };
      }
      apply();
    },
    /** Stays with the finger or the wheel. */
    follow(to: number) {
      if (motion) {
        motion.to = to;
      } else if (to !== fold) {
        fold = to;
        apply();
      }
    },
  };
}
