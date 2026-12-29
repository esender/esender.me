/**
 * Connects the HTML of a page to the scene. Runs once; the canvas and the
 * controls survive page changes, everything else is looked up again.
 */
import { Conditions } from "@scene/conditions";
import type { ObjectId } from "@scene/places";
import type { Scene } from "@scene/scene";
import { PLACES, type PlaceId } from "@scene/types";
import { setUpControls } from "@scripts/controls";
import { onWalkGesture } from "@scripts/walk";

const NARROW = 700;

const conditions = new Conditions();
let scene: Scene | undefined;
let settledAt: PlaceId | null = null;

const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
];
const inWorld = () => document.body.dataset.view === "world";
const sections = () => all("#card [data-section]");
const currentSection = () => sections().find((s) => !s.hidden);
const placeOf = (element: HTMLElement) => element.dataset.place as PlaceId;

const controls = setUpControls(conditions, () => drawStills());

/** Shows one part of the card and walks to its place. */
function openSection(name: string, jump = false) {
  const section = sections().find((s) => s.dataset.section === name);
  if (!section) return;
  closePreview();
  for (const s of sections()) s.hidden = s !== section;
  for (const link of all("[data-section-link]")) {
    if (link.dataset.sectionLink === name) {
      link.setAttribute("aria-current", jump ? "page" : "true");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  scene?.show(placeOf(section), false, jump);
  placeLabels();
}

function goTo(name: string) {
  openSection(name);
  const hash = name === "home" ? "" : `#${name}`;
  // Keep the state: the router stores the scroll position in it.
  history.replaceState(history.state, "", `/${hash}`);
}

/** Walks one section to the left or to the right. */
function step(direction: 1 | -1) {
  if (!inWorld()) return;
  const inOrder = sections().sort(
    (a, b) => PLACES.indexOf(placeOf(a)) - PLACES.indexOf(placeOf(b))
  );
  const index = inOrder.findIndex((s) => s === currentSection());
  // A preview hides its section; walk on from the place itself.
  const from = index < 0 ? inOrder.findIndex((s) => previewIs(s)) : index;
  const next = inOrder[from + direction]?.dataset.section;
  if (next) goTo(next);
}

const openedPreview = () => all("#card [data-preview]").find((p) => !p.hidden);
const previewIs = (section: HTMLElement) =>
  openedPreview()?.dataset.of === section.dataset.section;

function openPreview(id: string) {
  const preview = all("#card [data-preview]").find(
    (p) => p.dataset.preview === id
  );
  if (!preview) return;
  closePreview();
  for (const section of sections()) section.hidden = true;
  preview.hidden = false;
  markLabels(id);
}

function closePreview() {
  const preview = openedPreview();
  if (!preview) return;
  preview.hidden = true;
  const { of, preview: id } = preview.dataset;
  for (const s of sections()) s.hidden = s.dataset.section !== of;
  markLabels(null);
  if (preview.contains(document.activeElement)) {
    all(".label")
      .find((l) => l.dataset.opens === id)
      ?.focus();
  }
}

function markLabels(id: string | null) {
  for (const label of all(".label")) {
    label.classList.toggle("is-open", !!id && label.dataset.opens === id);
  }
}

/** Puts the labels of the current place above their objects. */
function placeLabels() {
  const card = document.querySelector("#card")?.getBoundingClientRect();
  for (const label of all(".label")) {
    label.hidden = !scene || placeOf(label) !== settledAt;
    if (label.hidden || !scene || !card) continue;
    const point = scene.labelPosition(label.dataset.object as ObjectId);
    const { offsetWidth: width, offsetHeight: height } = label;
    let left = point.x - width / 2;
    let top = point.y - height;
    // Never under the card or the nav, never outside the screen.
    if (innerWidth < NARROW) top = Math.max(top, card.bottom + 8);
    else if (top < card.bottom) left = Math.max(left, card.right + 8);
    left = Math.max(6, Math.min(innerWidth - width - 6, left));
    top = Math.max(76, top);
    label.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }
}

/** Fills the pictures of entries that have no photo. */
function drawStills() {
  for (const canvas of all("canvas[data-still]")) {
    const place = canvas.dataset.still as PlaceId;
    const offset = Number(canvas.dataset.offset);
    scene?.drawStill(canvas as HTMLCanvasElement, place, offset);
  }
}

/** Brings the scene in line with the page that is open now. */
function syncPage(jump: boolean) {
  settledAt = null;
  if (inWorld()) {
    openSection(location.hash.slice(1) || "home", jump);
    // An unknown address, such as an old anchor, still shows the start.
    if (!currentSection()) openSection("home", jump);
  }
  const section = inWorld() ? currentSection() : undefined;
  const place = placeOf(section ?? document.body);
  scene?.show(place, !inWorld(), jump);
  drawStills();
}

async function start() {
  const stage = document.querySelector<HTMLElement>("#stage");
  const canvas = stage?.querySelector("canvas");
  if (!stage || !canvas || typeof OffscreenCanvas === "undefined") return;
  const { Scene } = await import("@scene/scene");
  scene = new Scene(canvas, conditions, {
    onSettled: (place) => {
      settledAt = inWorld() ? place : null;
      placeLabels();
    },
    onTick: controls.refresh,
    onReady: () => {
      stage.dataset.ready = "";
      drawStills();
    },
    onError: controls.hide,
  });
  controls.show();
  syncPage(true);
}

document.addEventListener(
  "click",
  (event) => {
    const target = event.target as Element;
    const plain =
      event.button === 0 &&
      !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
    if (!inWorld() || !plain) return;

    const link = target.closest<HTMLElement>("[data-section-link]");
    const label = target.closest<HTMLElement>(".label[data-opens]");
    if (link?.dataset.sectionLink) {
      event.preventDefault();
      goTo(link.dataset.sectionLink);
    } else if (label?.dataset.opens) {
      event.preventDefault();
      openPreview(label.dataset.opens);
    } else if (target.closest("[data-close-preview]")) {
      closePreview();
    }
  },
  // Before the router, which follows every link that nobody has handled.
  { capture: true }
);

onWalkGesture(step);
addEventListener("resize", placeLabels);
addEventListener("hashchange", () => inWorld() && syncPage(false));
document.addEventListener("astro:after-swap", () => syncPage(false));

syncPage(true);
start().catch((error) => {
  // The site works without the scene, so report the problem and go on.
  console.error("The world could not start", error);
  controls.hide();
});
