import {
  between,
  isNarrow,
  type View,
  viewOf,
  worldScale,
} from "@scene/camera";
import type { Conditions } from "@scene/conditions";
import { type LitLayers, lightAt, lightLayers } from "@scene/light";
import { clamp, lerp, penOn } from "@scene/pixels";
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
/** Seconds in which the stage folds into the strip, or opens again. */
const FOLD_TIME = 0.7;
/** Seasons kept in memory; each one takes about 15 MB. */
const SEASONS_KEPT = 2;

/**
 * Milliseconds between two frames while the hiker stands: 30 per second save
 * the battery. A little less than 1000 / 30, as screens are never exact.
 */
const REST_FRAME = 31;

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

  /** 0 fills the screen, 1 is the strip; between them the stage is folding. */
  #fold = 0;
  #folding: { from: View; fold: number; elapsed: number } | null = null;
  /** The view in the last frame. */
  #view: View | null = null;
  #strip = false;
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

    new IntersectionObserver(([entry]) => {
      this.#visible = entry.isIntersecting;
      if (this.#visible) this.#requestFrame();
      // Nobody sees the rest, and no more frames come to finish it.
      else this.#endFold();
    }).observe(canvas);
    // Start baking now; the first frame may come much later.
    this.#currentLayers();
    this.#requestFrame();
  }

  /** Moves the hiker to a place; `jump` skips the walk. */
  show(place: PlaceId, strip: boolean, jump = false) {
    this.#setStrip(strip, jump || this.#calm.matches);
    this.#target = PLACES.indexOf(place);
    const distance = Math.abs(this.#target - this.#position);
    this.#speed = Math.max(WALK_SPEED, distance / LONGEST_WALK);
    if (jump || this.#calm.matches) this.#position = this.#target;
  }

  get #stage() {
    return this.#canvas.parentElement ?? this.#canvas;
  }

  /**
   * Folds the stage into the strip or opens it. The page has already changed
   * its CSS height, so start from the view that is still on screen.
   */
  #setStrip(strip: boolean, jump: boolean) {
    if (jump || !this.#view) {
      this.#strip = strip;
      this.#endFold();
    } else if (strip !== this.#strip) {
      this.#strip = strip;
      this.#folding = { from: this.#view, fold: this.#fold, elapsed: 0 };
      this.#stage.dataset.folding = "";
      this.#stage.style.height = `${this.#view.height}px`;
    }
  }

  #endFold() {
    this.#fold = this.#strip ? 1 : 0;
    this.#folding = null;
    delete this.#stage.dataset.folding;
    this.#stage.style.height = "";
  }

  /** The view of this frame; while the stage folds, it is on its way. */
  #nextView(seconds: number): View {
    const stage = this.#stage;
    // The page decides about the final height; it may change on the way.
    stage.style.height = "";
    const target = viewOf(this.#screen, this.#strip);
    if (!this.#folding) return target;
    this.#folding.elapsed += seconds;
    const progress = clamp(this.#folding.elapsed / FOLD_TIME);
    if (progress === 1) {
      this.#endFold();
      return target;
    }
    const eased = progress * progress * (3 - 2 * progress);
    const view = between(this.#folding.from, target, eased);
    stage.style.height = `${view.height}px`;
    this.#fold = lerp(this.#folding.fold, this.#strip ? 1 : 0, eased);
    return view;
  }

  get #screen() {
    const { clientWidth: width, clientHeight: height } = this.#stage;
    return {
      width,
      height,
      windowHeight: innerHeight,
      density: devicePixelRatio,
    };
  }

  /** Where a label belongs, in CSS pixels from the corner of the canvas. */
  labelPosition(id: ObjectId) {
    const { x, y } = labelPoint(id);
    return {
      x: (x - this.#cameraX) * this.#scale,
      y: (y + this.#ground - BASE) * this.#scale,
    };
  }

  /** The box of a spot, in CSS pixels from the corner of the canvas. */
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
    return this.#folding !== null || this.#position !== this.#target;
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

  /** Fits the small canvas to the stage. Returns its size in art pixels. */
  #resize({ height, scale }: View): [number, number] {
    const w = Math.max(1, Math.ceil(this.#stage.clientWidth / scale));
    const h = Math.max(1, Math.ceil(height / scale));
    const { style } = this.#canvas;
    if (this.#canvas.width !== w || this.#canvas.height !== h) {
      this.#canvas.width = w;
      this.#canvas.height = h;
      this.#calmKey = "";
    }
    style.width = `${w * scale}px`;
    style.height = `${h * scale}px`;
    this.#scale = scale;
    return [w, h];
  }

  #draw(layers: Layers, season: Season, time: number, seconds: number) {
    const { hour, rain } = this.#conditions;
    const view = this.#nextView(seconds);
    this.#view = view;
    const fold = this.#fold;
    const [w, h] = this.#resize(view);
    const walking = this.#walk(seconds);

    const hikerX = this.#position * GAP;
    this.#cameraX = Math.round(hikerX - Math.round(view.hiker / view.scale));
    this.#ground = Math.round(view.ground / view.scale);

    const tenMinutes = Math.round(hour * 6);
    const litKey = [tenMinutes, season, rain].join();
    const light = lightAt(season, hour, rain);
    // Relighting is slow, so never in the middle of a movement.
    if (!this.#lit || (litKey !== this.#litKey && !this.#folding)) {
      this.#litKey = litKey;
      this.#lit = lightLayers(layers, season, light, rain);
    }

    // With reduced motion nothing moves, so most frames would be the same.
    const calm = this.#calm.matches;
    // Only in front of the visitor: not in the strip and not on the way.
    const spots = fold === 0 && this.#position === 0 && this.#target === 0;
    const calmKey = [litKey, this.#cameraX, fold, spots, this.hotSpot].join();
    if (!calm || calmKey !== this.#calmKey) {
      this.#calmKey = calmKey;
      drawFrame({
        ctx: this.#ctx,
        pen: penOn(this.#ctx),
        w,
        h,
        time: calm ? 0 : time,
        season,
        hour,
        rain,
        light,
        layers,
        lit: this.#lit,
        fold,
        narrow: isNarrow(this.#screen.width),
        zoom: view.scale / worldScale(this.#screen),
        cameraX: this.#cameraX,
        ground: this.#ground,
        hikerX,
        walking,
        spots,
        hotSpot: this.hotSpot,
      });
    }

    // Labels may appear just before the last, slow steps are done.
    const arrived = Math.abs(this.#target - this.#position) < 0.06;
    const place = arrived && !this.#folding ? PLACES[this.#target] : null;
    const settledKey = [walking ? time : "", place, w, h, fold].join();
    if (settledKey !== this.#settledKey) {
      this.#settledKey = settledKey;
      this.#callbacks.onSettled(place);
    }
  }
}
