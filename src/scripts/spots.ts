import type { Scene } from "@scene/scene";
import type { SpotId } from "@scene/spots";
import { bubbleAt, markX } from "@scripts/bubble";

const spots = () => [...document.querySelectorAll<HTMLElement>("[data-spot]")];
const idOf = (spot: HTMLElement) => spot.dataset.spot as SpotId;
const bubbleOf = (spot: HTMLElement) =>
  document.getElementById(spot.getAttribute("aria-controls") ?? "");
const isOpen = (spot: HTMLElement) =>
  spot.getAttribute("aria-expanded") === "true";

/** The things in the city that talk (`Spot.astro`). */
export function setUpSpots() {
  /** Only while the hiker stands in the city. */
  let scene: Scene | null = null;
  let plain = false;

  /** Lets one thing talk, or nothing. */
  function open(opened: HTMLElement | null) {
    for (const spot of spots()) {
      const bubble = bubbleOf(spot);
      if (!bubble) continue;
      spot.setAttribute("aria-expanded", String(spot === opened));
      bubble.hidden = !plain && spot !== opened;
    }
    pointAt(null);
    position();
  }

  /** Marks a thing in the scene; without one, the open thing stays marked. */
  function pointAt(spot: HTMLElement | null) {
    const marked = spot ?? spots().find(isOpen);
    if (scene) scene.hotSpot = marked ? idOf(marked) : null;
  }

  function position() {
    for (const spot of spots()) {
      spot.hidden = !scene;
      if (!scene) continue;
      const box = scene.spotBox(idOf(spot));
      spot.style.left = `${box.x}px`;
      spot.style.top = `${box.y}px`;
      spot.style.width = `${box.width}px`;
      spot.style.height = `${box.height}px`;
      const mark = markX(box, innerWidth);
      spot.style.setProperty("--mark", `${mark - box.x}px`);

      const bubble = bubbleOf(spot);
      if (!bubble || bubble.hidden) continue;
      const size = { width: bubble.offsetWidth, height: bubble.offsetHeight };
      const { left, top, tail } = bubbleAt(mark, box.y, size, innerWidth);
      bubble.style.left = `${left}px`;
      bubble.style.top = `${top}px`;
      bubble.style.setProperty("--tail", `${tail}px`);
    }
  }

  for (const type of ["pointerover", "focusin"]) {
    document.addEventListener(type, (event) => {
      pointAt((event.target as Element).closest<HTMLElement>("[data-spot]"));
    });
  }

  document.addEventListener("keydown", (event) => {
    const spot = spots().find(isOpen);
    if (event.key !== "Escape" || !spot) return;
    open(null);
    spot.focus();
  });

  return {
    close: () => open(null),
    toggle: (spot: HTMLElement) => open(isOpen(spot) ? null : spot),
    /** Puts the buttons over the things, or hides them without a scene. */
    place(inCity: Scene | null) {
      scene = inCity;
      position();
    },
    /** There is nothing to click, so all sentences are shown as plain text. */
    showPlain() {
      plain = true;
      document.body.dataset.plain = "";
      open(null);
    },
    /** A new page has a new body. */
    refresh() {
      if (plain) this.showPlain();
    },
  };
}
