import { isNarrow, placeOf, type View, viewOf } from "@scene/camera";
import type { Conditions } from "@scene/conditions";
import { type LitLayers, lightAt, lightLayers } from "@scene/light";
import { contextOf, createCanvas, penOn } from "@scene/pixels";
import { labelPoint, type ObjectId } from "@scene/places";
import { drawFrame } from "@scene/render";
import { SPOTS, type SpotId } from "@scene/spots";
import { drawStill } from "@scene/still";
import { BASE, GAP } from "@scene/terrain";
import {
  bitmapsOf,
  type Layers,
  PLACES,
  type PlaceId,
  type Season,
} from "@scene/types";

/** Walking speed in places per second. */
const WALK_SPEED = 0.66;
/** The longest walk, in seconds: long ways are walked faster. */
const LONGEST_WALK = 3.5;
/** Seasons kept in memory; each one takes about 15 MB. */
const SEASONS_KEPT = 2;

/**
 * Milliseconds between two frames while the hiker stands: 30 per second save
 * the battery. A little less than 1000 / 30, as screens are never exact.
 */
const REST_FRAME = 31;

/** Most texels for one art pixel while the camera moves back. */
const FINEST = 4;

interface Callbacks {
  /** The hiker arrived at a place, left it, or the screen was resized. */
  onSettled: (place: PlaceId | null) => void;
  /** Called once per drawn frame. */
  onTick: () => void;
  onReady: () => void;
  onError: () => void;
}

/** Keeps the canvas alive: baking, walking and the frame loop. */
export class Scene {
  #canvas: HTMLCanvasElement;
  #ctx: CanvasRenderingContext2D;
  #conditions: Conditions;
  #callbacks: Callbacks;
  #calm = matchMedia("(prefers-reduced-motion: reduce)");

  #worker: Worker;
  #baked = new Map<Season, Layers>();
  #requested = new Set<Season>();
  /** The season on screen, until the next one has been baked. */
  #shownSeason: Season | null = null;

  #lit: LitLayers | null = null;
  #litKey = "";
  #calmKey = "";
  #settledKey = "";

  /** The picture, one pixel for each art pixel. */
  #picture = createCanvas(1, 1);
  #view: View | null = null;
  /** 0 fills the screen, 1 is the strip. */
  #fold = 0;
  /** The spot that the visitor points at. */
  hotSpot: SpotId | null = null;
  #target = 0;
  #position = 0;
  #speed = WALK_SPEED;
  #scale = 2;
  #cameraX = 0;
  #ground = 0;
  #lastFrame = 0;
  #visible = true;
  #frameRequest = 0;

  constructor(
    canvas: HTMLCanvasElement,
    conditions: Conditions,
    callbacks: Callbacks
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas is not available");
    this.#canvas = canvas;
    this.#ctx = ctx;
    this.#conditions = conditions;
    this.#callbacks = callbacks;

    this.#worker = new Worker(new URL("./bake.worker.ts", import.meta.url), {
      type: "module",
    });
    this.#worker.addEventListener("message", ({ data }) => {
      this.#store(data.season, data.layers);
    });
    this.#worker.addEventListener("error", () => callbacks.onError());

    // Not of the canvas: before the first frame it is small and may be cut off.
    new IntersectionObserver(([entry]) => {
      this.#visible = entry.isIntersecting;
      if (this.#visible) this.#requestFrame();
    }).observe(this.#stage);
    // Start baking now; the first frame may come much later.
    this.#currentLayers();
    this.#requestFrame();
  }

  /** Moves the hiker to a place; `jump` skips the walk. */
  show(place: PlaceId, jump = false) {
    this.#target = PLACES.indexOf(place);
    const distance = Math.abs(this.#target - this.#position);
    this.#speed = Math.max(WALK_SPEED, distance / LONGEST_WALK);
    if (jump || this.#calm.matches) this.#position = this.#target;
  }

  get #stage() {
    return this.#canvas.parentElement ?? this.#canvas;
  }

  get #screen() {
    const { clientWidth: width, clientHeight: height } = this.#stage;
    return { width, height, density: devicePixelRatio };
  }

  /** Moves the camera back (1) or close (0). The picture stays the same. */
  set fold(fold: number) {
    this.#fold = fold;
    if (!this.#view) return;
    this.#present();
    this.#place(this.#view);
  }

  /** Lays the canvas on the stage. */
  #place(view: View) {
    const root = getComputedStyle(document.documentElement);
    const size = (name: string) =>
      Number.parseFloat(root.getPropertyValue(name));
    const ground = size("--strip-height") - size("--strip-soil");
    let { x, y, zoom } = placeOf(view, this.#fold, ground);
    if (this.#fold === 1) {
      x = Math.round(x * devicePixelRatio) / devicePixelRatio;
      y = Math.round(y * devicePixelRatio) / devicePixelRatio;
    }
    const { style } = this.#canvas;
    style.width = `${this.#picture.width * view.scale}px`;
    style.height = `${this.#picture.height * view.scale}px`;
    style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
  }

  /**
   * Shows the picture. At rest an art pixel covers whole device pixels. On the
   * way it does not, and hard edges would ripple, so then the browser gets a
   * larger picture that it can make smaller smoothly.
   */
  #present() {
    const { width, height } = this.#picture;
    const moving = this.#fold > 0 && this.#fold < 1;
    const smooth = moving && this.#view !== null && this.#view.zoom < 1;
    const size = smooth ? FINEST : 1;
    const canvas = this.#canvas;
    if (canvas.width !== width * size || canvas.height !== height * size) {
      canvas.width = width * size;
      canvas.height = height * size;
    }
    canvas.toggleAttribute("data-smooth", smooth);
    this.#ctx.imageSmoothingEnabled = false;
    this.#ctx.drawImage(this.#picture, 0, 0, canvas.width, canvas.height);
  }

  /** Where a label belongs, in CSS pixels from the corner of the open stage. */
  labelPosition(id: ObjectId) {
    const { x, y } = labelPoint(id);
    return {
      x: (x - this.#cameraX) * this.#scale,
      y: (y + this.#ground - BASE) * this.#scale,
    };
  }

  /** The box of a spot, in CSS pixels from the corner of the open stage. */
  spotBox(id: SpotId) {
    const { x, y, w, h } = SPOTS[id];
    const scale = this.#scale;
    return {
      x: (x - this.#cameraX) * scale,
      y: (y + this.#ground - BASE) * scale,
      width: w * scale,
      height: h * scale,
    };
  }

  /** Draws a still of the current season; `false` while it is being baked. */
  drawStill(canvas: HTMLCanvasElement, place: PlaceId, offset: number) {
    const season = this.#conditions.season;
    const layers = this.#baked.get(season);
    if (layers) drawStill(canvas, layers, season, place, offset);
    return layers !== undefined;
  }

  #store(season: Season, layers: Layers) {
    this.#requested.delete(season);
    this.#baked.set(season, layers);
    for (const [old, unused] of this.#baked) {
      if (this.#baked.size <= SEASONS_KEPT) break;
      const needed = [season, this.#conditions.season, this.#shownSeason];
      if (needed.includes(old)) continue;
      for (const bitmap of bitmapsOf(unused)) bitmap.close();
      this.#baked.delete(old);
    }
    if (season === this.#conditions.season) this.#callbacks.onReady();
  }

  /** The layers to draw now. Asks the worker for a season that is missing. */
  #currentLayers(): Layers | undefined {
    const wanted = this.#conditions.season;
    if (this.#baked.has(wanted)) {
      this.#shownSeason = wanted;
    } else if (!this.#requested.has(wanted)) {
      this.#requested.add(wanted);
      this.#worker.postMessage(wanted);
    }
    return this.#shownSeason ? this.#baked.get(this.#shownSeason) : undefined;
  }

  #requestFrame() {
    cancelAnimationFrame(this.#frameRequest);
    this.#frameRequest = requestAnimationFrame((time) => this.#tick(time));
  }

  #tick(time: number) {
    // The observer starts the loop again when the canvas scrolls into view.
    if (!this.#visible) return;
    this.#requestFrame();
    if (!this.#moving && time - this.#lastFrame < REST_FRAME) return;
    const seconds = Math.min(0.08, (time - this.#lastFrame) / 1000);
    this.#lastFrame = time;
    this.#conditions.advance(seconds);
    this.#callbacks.onTick();
    const layers = this.#currentLayers();
    if (layers && this.#shownSeason) {
      this.#draw(layers, this.#shownSeason, time, seconds);
    }
  }

  /** The camera moves; only then do slow frames show. */
  get #moving() {
    return this.#position !== this.#target;
  }

  #walk(seconds: number): -1 | 0 | 1 {
    const distance = this.#target - this.#position;
    if (Math.abs(distance) <= 0.004) {
      this.#position = this.#target;
      return 0;
    }
    const step = Math.min(this.#speed, Math.abs(distance) * 3.6) * seconds;
    this.#position += Math.sign(distance) * step;
    return distance < 0 ? -1 : 1;
  }

  /** Fits the picture to the stage. Returns its size in art pixels. */
  #resize(view: View): [number, number] {
    const { width, height } = this.#screen;
    const { scale, left, right } = view;
    const w = Math.max(1, Math.ceil(width / scale)) + left + right;
    const h = Math.max(1, Math.ceil(height / scale));
    if (this.#picture.width !== w || this.#picture.height !== h) {
      this.#picture = createCanvas(w, h);
      this.#calmKey = "";
    }
    this.#scale = scale;
    this.#view = view;
    this.#place(view);
    return [w, h];
  }

  #draw(layers: Layers, season: Season, time: number, seconds: number) {
    const { hour, rain } = this.#conditions;
    const view = viewOf(this.#screen);
    const [w, h] = this.#resize(view);
    const walking = this.#walk(seconds);

    const hikerX = this.#position * GAP;
    this.#cameraX = Math.round(hikerX - view.hiker / view.scale);
    this.#ground = Math.round(view.ground / view.scale);

    const tenMinutes = Math.round(hour * 6);
    const litKey = [tenMinutes, season, rain].join();
    const light = lightAt(season, hour, rain);
    if (!this.#lit || litKey !== this.#litKey) {
      this.#litKey = litKey;
      this.#lit = lightLayers(layers, season, light, rain);
    }

    // With reduced motion nothing moves, so most frames would be the same.
    const calm = this.#calm.matches;
    // Only in front of the visitor: not in the strip and not on the way.
    const spots =
      this.#fold === 0 && this.#position === 0 && this.#target === 0;
    const calmKey = [litKey, this.#cameraX, spots, this.hotSpot].join();
    if (!calm || calmKey !== this.#calmKey) {
      this.#calmKey = calmKey;
      const ctx = contextOf(this.#picture);
      drawFrame({
        ctx,
        pen: penOn(ctx),
        w,
        h,
        time: calm ? 0 : time,
        season,
        hour,
        rain,
        light,
        layers,
        lit: this.#lit,
        narrow: isNarrow(this.#screen.width),
        left: view.left,
        openWidth: w - view.left - view.right,
        cameraX: this.#cameraX - view.left,
        ground: this.#ground,
        hikerX,
        walking,
        spots,
        hotSpot: this.hotSpot,
      });
      this.#present();
    }

    // Labels may appear just before the last, slow steps are done.
    const arrived = Math.abs(this.#target - this.#position) < 0.06;
    const place = arrived && this.#fold === 0 ? PLACES[this.#target] : null;
    const settledKey = [walking ? time : "", place, w, h].join();
    if (settledKey !== this.#settledKey) {
      this.#settledKey = settledKey;
      this.#callbacks.onSettled(place);
    }
  }
}
