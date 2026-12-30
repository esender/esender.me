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
  if (scene) scene.open = open;
  if (open || settledAt === null) return;
  // The scene tells when the stage is open again.
  settledAt = null;
  spots.close();
  placeLabels();
});

/** About is below the world, on Home only. */
const below = () => document.querySelector<HTMLElement>("#below");
/** Marks About in the nav; Home when it is out of view. */
let atAbout = false;

/** How far to scroll until the stage is the strip and About is below it. */
function foldDistance() {
  const root = getComputedStyle(document.documentElement);
  const strip = Number.parseFloat(root.getPropertyValue("--strip-height"));
  const top = below()?.querySelector<HTMLElement>("#about")?.offsetTop ?? 0;
  return Math.max(1, top - strip);
}

/** The state of the stage that belongs to the page and its scroll position. */
function foldHere() {
  if (!inWorld()) return 1;
  if (below()?.hidden) return 0;
  return Math.max(0, Math.min(1, scrollY / foldDistance()));
}

function onScroll() {
  const stage = document.querySelector<HTMLElement>("#stage");
  const away = inWorld() && low.matches && !below()?.hidden;
  const beyond = away ? Math.max(0, scrollY - foldDistance()) : 0;
  stage?.style.setProperty("--away", `${beyond}px`);
  if (!inWorld()) return;
  const now = foldHere();
  fold.follow(now);
  if (now > 0.5 === atAbout || below()?.hidden) return;
  atAbout = now > 0.5;
  markLink(atAbout ? "about" : "home");
  history.replaceState(history.state, "", atAbout ? "/#about" : "/");
}

function scrollToAbout(open: boolean, jump = false) {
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
  const page = below();
  if (page) page.hidden = name !== "home";
  atAbout = false;
  markLink(name, jump ? "page" : "true");
  scene?.show(placeOf(section), jump);
  placeLabels();
}

function goTo(name: string) {
  if (name === "about" || (name === "home" && !below()?.hidden)) {
    closePreview();
    if (below()?.hidden) openSection("home");
    scrollToAbout(name === "about");
    return;
  }
  openSection(name);
  fold.moveTo(foldHere());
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
    openSection(name === "about" ? "home" : name || "home", jump);
    // An unknown address, such as an old anchor, still shows the start.
    if (!currentSection()) openSection("home", jump);
    // After a reload the visitor may already be further down.
    if (name === "about" && foldHere() < 1) scrollToAbout(true, true);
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
    } else if (target.closest('a[href="/#about"]')) {
      event.preventDefault();
      goTo("about");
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
addEventListener("hashchange", () => inWorld() && syncPage(false));
document.addEventListener("astro:after-swap", () => syncPage(false));

syncPage(true);
start().catch((error) => {
  // The site works without the scene, so report the problem and go on.
  console.error("The world could not start", error);
  controls.hide();
  spots.showPlain();
});
