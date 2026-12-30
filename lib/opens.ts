/**
 * What opens, runs or lights when you touch it, and how each part of it moves.
 * The parts are baked apart from the rooms (PARTS in scripts/house/kit.py), and
 * components/home/opens.ts moves them. Framework-free: the page names its buttons
 * from here, and the live house moves things and finds them under a pointer.
 */
import type { Vec3, ViewId } from "./house";

export type OpenId =
  | "balcony"
  | "curtains"
  | "fridge"
  | "freezer"
  | "plates"
  | "glasses"
  | "microwave"
  | "oven"
  | "hob"
  | "tap"
  | "fondue"
  | "window";

/** How one part goes from shut to open: round a hinge, along, or wider from one edge. */
export type Move =
  | { part: string; hinge: Vec3; axis: "x" | "y"; turn: number }
  | { part: string; slide: Vec3 }
  | { part: string; from: number; wide: number; slide?: Vec3 };

export type Box = readonly [Vec3, Vec3];
export type Opens = {
  id: OpenId;
  /** What pressing it does, shut and open. */
  names: readonly [string, string];
  /** Where its button is. */
  at: Vec3;
  /** Where it can be used from. Anywhere else it shuts behind you, unless it stays. */
  from: readonly ViewId[];
  stays?: boolean;
  /** Standing further off, pressing it walks you up to it. On a phone it may be out
      of sight; one that waits does so at the edge of the screen, under its name. */
  up?: { href: string; from: readonly ViewId[]; name: string; at?: Vec3; waits?: boolean };
  /** What a pointer has to hit. */
  box: Box;
  seconds: number;
  moves: readonly Move[];
};

const deg = Math.PI / 180;

export const OPENS: readonly Opens[] = [
  {
    id: "balcony",
    names: ["Open the balcony door", "Close the balcony door"],
    at: [-0.86, 1.25, -3.25],
    from: ["balcony"],
    // the living room has a label for this, among its others
    up: { href: "/#balcony", from: ["living"], name: "" },
    box: [[-2.0, 0, -3.35], [-0.7, 2.28, -3.2]],
    seconds: 0.9,
    moves: [{ part: "balcony", slide: [-0.77, 0, 0] }],
  },
  {
    id: "curtains",
    names: ["Draw the curtains", "Open the curtains"],
    at: [-0.23, 1.75, -3.05],
    from: ["living"],
    stays: true,
    box: [[-0.4, 0, -3.15], [-0.06, 2.5, -3.0]],
    seconds: 1.5,
    moves: [
      { part: "drape-l", from: -2.37, wide: 3.75 },
      { part: "drape-r", from: -0.08, wide: 3.88 },
      { part: "sheer-l", from: -2.015, wide: 3.4, slide: [0, 0, -0.065] },
      { part: "sheer-r", from: -0.435, wide: 3.62, slide: [0, 0, -0.065] },
    ],
  },
  {
    id: "fridge",
    names: ["Open the fridge", "Close the fridge"],
    at: [-1.66, 0.8, 4.5],
    from: ["fridge"],
    up: { href: "/#fridge", from: ["kitchen"], name: "Open the fridge", at: [-1.66, 0.4, 4.5], waits: true },
    box: [[-2.4, 0.05, 4.18], [-1.66, 1.17, 4.94]],
    seconds: 1.1,
    moves: [{ part: "fridge", hinge: [-1.7, 0, 4.935], axis: "y", turn: -100 * deg }],
  },
  {
    id: "freezer",
    names: ["Open the freezer", "Close the freezer"],
    at: [-1.66, 1.5, 4.5],
    from: ["fridge"],
    box: [[-2.4, 1.19, 4.18], [-1.66, 1.8, 4.94]],
    seconds: 1.0,
    moves: [{ part: "freezer", hinge: [-1.7, 0, 4.935], axis: "y", turn: -100 * deg }],
  },
  {
    id: "plates",
    names: ["Open the cupboard", "Close the cupboard"],
    at: [-0.15, 1.95, 5.35],
    from: ["kitchen", "stove"],
    box: [[-0.45, 1.42, 5.34], [0.15, 2.42, 5.7]],
    seconds: 0.8,
    moves: [{ part: "cup-tall", hinge: [0.148, 0, 5.36], axis: "y", turn: -105 * deg }],
  },
  {
    id: "glasses",
    names: ["Open the glasses cupboard", "Close the glasses cupboard"],
    at: [-1.39, 2.08, 5.35],
    from: ["kitchen", "stove"],
    box: [[-1.57, 1.8, 5.34], [-1.21, 2.42, 5.7]],
    seconds: 0.8,
    moves: [
      { part: "cup-right", hinge: [-1.212, 0, 5.36], axis: "y", turn: -105 * deg },
      { part: "cup-left", hinge: [-1.568, 0, 5.36], axis: "y", turn: 105 * deg },
    ],
  },
  {
    id: "microwave",
    names: ["Open the microwave", "Close the microwave"],
    at: [-0.72, 1.63, 5.33],
    from: ["kitchen", "stove"],
    box: [[-1.21, 1.42, 5.31], [-0.45, 1.83, 5.7]],
    seconds: 0.8,
    moves: [{ part: "microwave", hinge: [-0.455, 0, 5.36], axis: "y", turn: -100 * deg }],
  },
  {
    id: "hob",
    names: ["Light the stove", "Turn the stove off"],
    at: [-0.83, 1.09, 5.61],
    from: ["kitchen", "stove"],
    box: [[-1.21, 0.9, 5.05], [-0.45, 1.17, 5.7]],
    seconds: 0.35,
    moves: [],
  },
  {
    id: "oven",
    names: ["Open the oven", "Close the oven"],
    at: [-0.83, 0.55, 5.06],
    from: ["stove"],
    up: { href: "/#stove", from: ["kitchen"], name: "Go up to the stove", at: [-1.09, 0.84, 5.05] },
    box: [[-1.21, 0.26, 5.0], [-0.45, 0.9, 5.6]],
    seconds: 1.0,
    moves: [{ part: "oven", hinge: [0, 0.268, 5.1], axis: "x", turn: -86 * deg }],
  },
  {
    id: "tap",
    names: ["Run the tap", "Turn the tap off"],
    at: [-2.0, 1.32, 5.45],
    from: ["kitchen", "stove"],
    box: [[-2.3, 0.88, 5.2], [-1.86, 1.42, 5.62]],
    seconds: 0.35,
    moves: [],
  },
  {
    id: "fondue",
    names: ["Dip some bread in the fondue", "Dip some bread in the fondue"],
    at: [-0.17, 1.02, 4.3],
    from: ["pot"],
    up: { href: "/#fondue", from: ["kitchen"], name: "Go up to the fondue" },
    box: [[-0.32, 0.93, 4.16], [-0.02, 1.2, 4.44]],
    seconds: 4.6,
    moves: [],
  },
  {
    id: "window",
    names: ["Open the window", "Close the window"],
    at: [1.33, 4.6, 7.74],
    from: ["den"],
    stays: true,
    box: [[1.07, 3.82, 7.68], [2.03, 4.98, 7.8]],
    seconds: 0.9,
    moves: [{ part: "sash", slide: [0.44, 0, 0] }],
  },
];

/** Things that hide what is behind them from a pointer. */
const BLOCKS: readonly Box[] = [
  [[-0.47, 0, 3.95], [0.35, 0.93, 5.7]], // the peninsula
  [[-2.4, 1.84, 4.18], [-1.78, 2.65, 4.95]], // the cupboard over the fridge
  [[-2.4, 0, 4.18], [-1.67, 1.8, 4.95]], // the fridge itself, from the stove
];

/** What is open for as long as you stand somewhere. */
export const OPEN_AT: Partial<Record<ViewId, readonly OpenId[]>> = { balcony: ["balcony"], fridge: ["fridge"] };

/** Where its button is, seen from a view. */
export const spotOf = (o: Opens, view: ViewId): Vec3 => (o.from.includes(view) ? o.at : (o.up?.at ?? o.at));

export const opensAt = (view: ViewId) => OPENS.filter((o) => o.from.includes(view) || o.up?.from.includes(view));

/** How far along a ray a box is; null when it misses. */
function meets([lo, hi]: Box, from: Vec3, way: Vec3): number | null {
  let near = 0;
  let far = Infinity;
  for (let k = 0; k < 3; k++) {
    const a = (lo[k] - from[k]) / way[k];
    const b = (hi[k] - from[k]) / way[k];
    if (Number.isNaN(a) || Number.isNaN(b)) return null; // along a face
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? near : null;
}

/** The thing a pointer is on, for someone standing at a view. */
export function pick(view: ViewId, from: Vec3, way: Vec3): Opens | null {
  let best: Opens | null = null;
  let least = Infinity;
  for (const o of opensAt(view)) {
    const d = meets(o.box, from, way);
    if (d !== null && d < least) [best, least] = [o, d];
  }
  // a little slack: a thing may be as good as flush with what is round it
  for (const b of BLOCKS) if ((meets(b, from, way) ?? Infinity) < least - 0.05) return null;
  return best;
}
