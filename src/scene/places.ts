import { groundAt, placeX } from "@scene/terrain";
import type { PlaceId } from "@scene/types";
import type { DrawContext } from "./sprites/builder";
import { cabin, letterbox } from "./sprites/cabin";
import { kiosk, tvTower } from "./sprites/city";
import { signpost, tent } from "./sprites/forest";
import { camera, printsOnLine } from "./sprites/lake";
import { buildingSite, workshop } from "./sprites/workshop";

interface SceneObject {
  place: PlaceId;
  /** Art pixels from the centre of the place. */
  offset: number;
  /** Art pixels from the ground up to the label. */
  labelHeight: number;
  draw: (context: DrawContext) => void;
}

/** Two objects for each place, from left to right. */
export const OBJECTS = {
  tvTower: { place: "city", offset: -88, labelHeight: 262, draw: tvTower },
  kiosk: { place: "city", offset: 88, labelHeight: 62, draw: kiosk },
  workshop: { place: "workshop", offset: -84, labelHeight: 88, draw: workshop },
  buildingSite: {
    place: "workshop",
    offset: 88,
    labelHeight: 74,
    draw: buildingSite,
  },
  tent: { place: "forest", offset: -84, labelHeight: 66, draw: tent },
  signpost: { place: "forest", offset: 80, labelHeight: 72, draw: signpost },
  camera: { place: "lake", offset: -84, labelHeight: 82, draw: camera },
  prints: { place: "lake", offset: 88, labelHeight: 82, draw: printsOnLine },
  cabin: { place: "cabin", offset: -90, labelHeight: 112, draw: cabin },
  letterbox: { place: "cabin", offset: 86, labelHeight: 56, draw: letterbox },
} as const satisfies Record<string, SceneObject>;

export type ObjectId = keyof typeof OBJECTS;

export const objectX = ({ place, offset }: SceneObject) =>
  placeX(place) + offset;

/** Where the label of an object points, in world art pixels. */
export function labelPoint(id: ObjectId) {
  const x = objectX(OBJECTS[id]);
  return { x, y: Math.round(groundAt(x)) - OBJECTS[id].labelHeight - 5 };
}
