/**
 * Connects the HTML of a page to the scene. Runs once; the canvas and the
 * controls survive page changes, everything else is looked up again.
 */
import { Conditions } from "@scene/conditions";
import type { ObjectId } from "@scene/places";
import type { Scene } from "@scene/scene";
import { PLACES, type PlaceId } from "@scene/types";
import { NAV_BOTTOM } from "@scripts/bubble";
import { setUpControls } from "@scripts/controls";
import { setUpFold } from "@scripts/fold";
import { setUpSpots } from "@scripts/spots";
import { onWalkGesture } from "@scripts/walk";

const NARROW = 700;

const conditions = new Conditions();
let scene: Scene | undefined;
let settledAt: PlaceId | null = null;

const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
];
const inWorld = () => document.body.dataset.view === "world";
const sections = () => all("main [data-section]");
const currentSection = () => sections().find((s) => !s.hidden);
const placeOf = (element: HTMLElement) => element.dataset.place as PlaceId;

const controls = setUpControls(conditions, () => drawStills());
const spots = setUpSpots();
const calm = matchMedia("(prefers-reduced-motion: reduce)");
/** Too low for a header that stays, so the strip scrolls away. */
const low = matchMedia("(height < 600px)");

const fold = setUpFold((value) => {
  const open = value === 0;
  if (scene) scene.fold = value;
  if (open || settledAt === null) return;
  // The scene tells when the stage is open again.
  settledAt = null;
  spots.close();
  placeLabels();
});

/** The content below the world. Each section can have its own (`Below.astro`). */
const parts = (page = document) => [
  ...page.querySelectorAll<HTMLElement>("[data-below]"),
];
const currentPart = () => parts().find((part) => !part.hidden);
const partAt = (hash: string) => parts().find((p) => `#${p.id}` === hash);

function showPart(section: string, page = document) {
  for (const part of parts(page)) part.hidden = part.dataset.below !== section;
  const below = page.querySelector<HTMLElement>("#below");
  if (below) below.hidden = parts(page).every((part) => part.hidden);
}

/** How far to scroll until the stage is the strip and the content is below it. */
function foldDistance() {
  const root = getComputedStyle(document.documentElement);
  const strip = Number.parseFloat(root.getPropertyValue("--strip-height"));
  const top = currentPart()?.offsetTop ?? 0;
  return Math.max(1, top - strip);
}

/** The state of the stage that belongs to the page and its scroll position. */
function foldHere() {
  if (!inWorld()) return 1;
  if (!currentPart()) return 0;
  return Math.max(0, Math.min(1, scrollY / foldDistance()));
}

function onScroll() {
  const stage = document.querySelector<HTMLElement>("#stage");
  const away = inWorld() && low.matches && currentPart();
  const beyond = away ? Math.max(0, scrollY - foldDistance()) : 0;
  stage?.style.setProperty("--away", `${beyond}px`);
  if (!inWorld()) return;
  fold.follow(foldHere());
}

function scrollToPart(open: boolean, jump = false) {
  const behavior = jump || calm.matches ? "instant" : "smooth";
  scrollTo({ top: open ? foldDistance() : 0, behavior });
}

function markLink(name: string, value = "true") {
  for (const link of all("[data-section-link]")) {
    if (link.dataset.sectionLink === name) {
      link.setAttribute("aria-current", value);
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

/** Shows one part of the card and walks to its place. */
function openSection(name: string, jump = false) {
  const section = sections().find((s) => s.dataset.section === name);
  if (!section) return;
  closePreview();
  spots.close();
  for (const s of sections()) s.hidden = s !== section;
  showPart(name);
  markLink(name, jump ? "page" : "true");
  scene?.show(placeOf(section), jump);
  placeLabels();
}

function goTo(name: string) {
  // Already there: back up to the world.
  if (currentPart()?.dataset.below === name) {
    closePreview();
    scrollToPart(false);
    return;
  }
  openSection(name);
  // The new section starts in the world, also when the last one was scrolled.
  scrollToPart(false, true);
  fold.moveTo(foldHere());
  setAddress(name);
}

function setAddress(section = "home") {
  const hash = section === "home" ? "" : `#${section}`;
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

/** The part of the screen that the text covers: the card or the lines in the sky. */
function textBox() {
  if (currentSection()?.id !== "hello") {
    return document.querySelector("#card")?.getBoundingClientRect();
  }
  // Only the lines themselves; the heading box is wider than its text.
  const lines = document.createRange();
  const rects = all("#hello > :is(h1, .intro)").flatMap((element) => {
    lines.selectNodeContents(element);
    return [...lines.getClientRects()];
  });
  return {
    right: Math.max(...rects.map((r) => r.right)),
    bottom: Math.max(...rects.map((r) => r.bottom)),
  };
}

/** Puts the labels of the current place above their objects. */
function placeLabels() {
  spots.place(scene && settledAt === "city" ? scene : null);
  const text = textBox();
  for (const label of all(".label")) {
    label.hidden = !scene || placeOf(label) !== settledAt;
    if (label.hidden || !scene || !text) continue;
    const point = scene.labelPosition(label.dataset.object as ObjectId);
    const { offsetWidth: width, offsetHeight: height } = label;
    let left = point.x - width / 2;
    let top = point.y - height;
    // Never under the text or the nav, never outside the screen.
    if (innerWidth < NARROW) top = Math.max(top, text.bottom + 8);
    else if (top < text.bottom) left = Math.max(left, text.right + 8);
    left = Math.max(6, Math.min(innerWidth - width - 6, left));
    top = Math.max(NAV_BOTTOM, top);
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
  spots.refresh();
  if (inWorld()) {
    const name = location.hash.slice(1);
    const part = partAt(location.hash);
    openSection(part?.dataset.below ?? (name || "home"), jump);
    // An unknown address, such as an old anchor, still shows the start.
    if (!currentSection()) openSection("home", jump);
    if (part) {
      scrollToPart(true, true);
      // Only a way in: a reload keeps the place where the visitor is.
      setAddress(part.dataset.below);
    }
  }
  fold.moveTo(foldHere(), jump);
  onScroll();
  const section = inWorld() ? currentSection() : undefined;
  const place = placeOf(section ?? document.body);
  scene?.show(place, jump);
  drawStills();
}

async function start() {
  const stage = document.querySelector<HTMLElement>("#stage");
  const canvas = stage?.querySelector("canvas");
  if (!stage || !canvas || typeof OffscreenCanvas === "undefined") {
    spots.showPlain();
    return;
  }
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
    onError: () => {
      controls.hide();
      // A season that is already on the screen goes on without the others.
      if (stage.dataset.ready === undefined) spots.showPlain();
    },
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
    const down = target.closest<HTMLAnchorElement>('a[href^="/#"]');
    const label = target.closest<HTMLElement>(".label[data-opens]");
    const spot = target.closest<HTMLElement>("button[data-spot]");
    if (spot) {
      spots.toggle(spot);
      return;
    }
    if (!target.closest(".bubble")) spots.close();
    if (link?.dataset.sectionLink) {
      event.preventDefault();
      goTo(link.dataset.sectionLink);
    } else if (down && partAt(down.hash) === currentPart()) {
      event.preventDefault();
      scrollToPart(true);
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
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", () => {
  placeLabels();
  onScroll();
});
addEventListener("hashchange", () => {
  if (!inWorld()) return;
  scrollToPart(false, true);
  syncPage(false);
});
// The router restores the scroll position in the swap, so by then the page
// needs the height of its own section.
document.addEventListener("astro:before-swap", ({ newDocument, to }) => {
  const { hash } = to;
  const part = parts(newDocument).find((p) => `#${p.id}` === hash);
  showPart(part?.dataset.below ?? (hash.slice(1) || "home"), newDocument);
});
// Cloudflare hides the email addresses in the HTML of every page and adds a script
// that decodes them. The router would run it for one page only, not for the next.
document.addEventListener("astro:before-swap", ({ newDocument }) => {
  newDocument
    .querySelector("script[src*='/email-decode.']")
    ?.setAttribute("data-astro-rerun", "");
});
document.addEventListener("astro:after-swap", () => syncPage(false));

syncPage(true);
start().catch((error) => {
  // The site works without the scene, so report the problem and go on.
  console.error("The world could not start", error);
  controls.hide();
  spots.showPlain();
});
