/**
 * How the camera gets from where it is to a view. The whole walk is worked out
 * before the first step: the way round things (lib/house.ts), where to look on
 * the way, and one speed for walking and turning together, so that neither can
 * run away from the other. A walk can be broken off at any moment for another;
 * the new one starts from the same place, at the same speed.
 */
import { route, type Vec3, type Zone } from "./house";

/** Everything about the camera that moves. */
export type Stance = { p: Vec3; yaw: number; pitch: number; fov: number };

/** The room each one opens onto, going towards the landing. */
const NEXT: Partial<Record<Zone, Zone>> = { entry: "living", kitchen: "living", living: "landing", balcony: "living", den: "landing", bedroom: "landing" };
/** Straight through the bedroom door before turning: beside it is wall. */
const DOORSTEP: Partial<Record<Zone, Vec3[]>> = { bedroom: [[0.95, 4.5, 0.12]] };
/** The waypoints between a room and its next. */
const chain = (z: Zone): Vec3[] => [...(DOORSTEP[z] ?? []), ...(NEXT[z] ? route(z, NEXT[z]) : [])];
const toRoot = (z: Zone): Zone[] => (NEXT[z] ? [z, ...toRoot(NEXT[z])] : [z]);

/** Where a stretch of a walk is: loose in a room, or between two waypoints. */
export type Where = { room: Zone } | { chain: Zone; i: number };
type Stop = { p: Vec3; chain: Zone; i: number };

function stops(from: Zone, to: Zone): Stop[] {
  const a = toRoot(from);
  const b = toRoot(to);
  const meet = a.find((z) => b.includes(z))!;
  const along = (z: Zone) => chain(z).map((p, i) => ({ p, chain: z, i }));
  return [...a.slice(0, a.indexOf(meet)).flatMap(along), ...b.slice(0, b.indexOf(meet)).flatMap(along).reverse()];
}

/** The rest of the way when setting out from the middle of a stretch. */
function onward(from: Where, to: Zone): Stop[] {
  if ("room" in from) return stops(from.room, to);
  const { chain: z, i } = from;
  const here = chain(z).map((p, n) => ({ p, chain: z, i: n }));
  // back into the room this chain leaves, or on to the next one
  return toRoot(to).includes(z) ? [...here.slice(0, i + 1).reverse(), ...stops(z, to)] : [...here.slice(i + 1), ...stops(NEXT[z]!, to)];
}

function between(a: Stop | Zone, b: Stop | Zone): Where {
  if (typeof a !== "string" && typeof b !== "string" && a.chain === b.chain) return { chain: a.chain, i: Math.min(a.i, b.i) };
  const sides = (s: Stop | Zone): Zone[] =>
    typeof s === "string" ? [s] : [...(s.i === 0 ? [s.chain] : []), ...(s.i === chain(s.chain).length - 1 ? [NEXT[s.chain]!] : [])];
  return { room: sides(a).find((z) => sides(b).includes(z)) ?? sides(b)[0] };
}

/** Metres a second, and radians a second. A turn costs what the steps would. */
export const TOP_SPEED = 5.4;
export const TOP_TURN = 2.3;
const TURN = TOP_SPEED / TOP_TURN;
const LENS = 0.05;
/** Getting up to speed, and slowing down, in seconds. */
const RAMP = 0.55;
/** How long an interrupted walk takes to shed the speed it had elsewhere. */
const SHED = 0.45;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const PI2 = Math.PI * 2;
const wrap = (a: number) => a - PI2 * Math.round(a / PI2);

/** A line through the stops with its corners taken off, which keeps inside them. */
function smoothLine(points: Vec3[], where: Where[]) {
  const out: { p: Vec3; where: Where }[] = [{ p: points[0], where: where[0] }];
  const far = (a: Vec3, b: Vec3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const push = (p: Vec3, w: Where) => {
    const a = out[out.length - 1].p;
    const n = Math.ceil(far(a, p) / 0.06);
    for (let i = 1; i <= n; i++) out.push({ p: mix(a, p, i / n), where: w });
  };
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const r = Math.min(0.55, far(a, b) * 0.48, far(b, c) * 0.48);
    const [p, q] = [mix(b, a, r / (far(a, b) || 1)), mix(b, c, r / (far(b, c) || 1))];
    push(p, where[i - 1]);
    for (let t = 0.125; t <= 1; t += 0.125) push(mix(mix(p, b, t), mix(b, q, t), t), t <= 0.5 ? where[i - 1] : where[i]);
  }
  push(points[points.length - 1], where[where.length - 1]);
  return out;
}

const STEPS = 72; // to a full turn
/**
 * Where to look along the way: ahead on the stairs and in the hall, mostly at
 * what you came for in a room, and never turning more than it is worth. Coming
 * down into the living room you already face it, so you back away from it.
 */
function headings(line: { p: Vec3 }[], from: number, to: number) {
  const n = line.length;
  const unit = PI2 / STEPS;
  const span = STEPS * 2 + 1; // a turn either way of where you look now
  const mid = STEPS;
  const cost = new Float64Array(span).fill(Infinity);
  cost[mid] = 0;
  const back: Int16Array[] = [];
  const reach = 5;
  // one column for each 12 cm, or enough of them for a turn on the spot
  const columns = Math.max(28, Math.ceil(n / 2));
  const total = line.slice(1).reduce((s, l, i) => s + Math.hypot(l.p[0] - line[i].p[0], l.p[1] - line[i].p[1], l.p[2] - line[i].p[2]), 0);
  const ds = Math.max(0.05, total / columns);
  const at = (c: number) => line[Math.min(n - 1, Math.round((c / columns) * (n - 1)))].p;
  for (let c = 1; c <= columns; c++) {
    const [a, b] = [at(c - 1), at(c)];
    const flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const stairs = Math.abs(b[1] - a[1]) > 0.3 * flat && flat > 1e-3 && total > 4;
    const upstairs = b[1] > 4.2 && Math.abs(b[2] - 2.3) < 1.7;
    const weight = flat < 1e-3 ? 0 : stairs ? 1.4 : upstairs ? 0.7 : 0.05;
    const going = Math.atan2(b[0] - a[0], -(b[2] - a[2]));
    const next = new Float64Array(span).fill(Infinity);
    const came = new Int16Array(span);
    for (let j = 0; j < span; j++) {
      const miss = weight * ds * (1 - Math.cos(from + (j - mid) * unit - going));
      for (let k = Math.max(0, j - reach); k <= Math.min(span - 1, j + reach); k++) {
        const turn = (j - k) * unit;
        const v = cost[k] + miss + (0.3 * turn * turn) / ds;
        if (v < next[j]) {
          next[j] = v;
          came[j] = k;
        }
      }
    }
    cost.set(next);
    back.push(came);
  }
  // the end is exact: whichever whole turn of it was cheapest to reach
  let end = mid;
  let target = from + wrap(to - from);
  let best = Infinity;
  for (const full of [-1, 0, 1]) {
    const want = from + wrap(to - from) + full * PI2;
    const j = Math.round((want - from) / unit) + mid;
    if (j >= 0 && j < span && cost[j] < best) [best, end, target] = [cost[j], j, want];
  }
  const coarse = new Array<number>(columns + 1);
  for (let c = columns, j = end; c >= 0; c--) {
    coarse[c] = from + (j - mid) * unit;
    if (c) j = back[c - 1][j];
  }
  coarse[0] = from;
  coarse[columns] = target;
  return coarse;
}

function smooth(v: number[], passes: number) {
  let a = v;
  for (let k = 0; k < passes; k++) a = a.map((x, i) => (i && i < a.length - 1 ? (a[i - 1] + 2 * x + a[i + 1]) / 4 : x));
  return a;
}

type State = [number, number, number, number, number, number];
const pack = (s: Stance): State => [...s.p, s.yaw * TURN, s.pitch * TURN, s.fov * LENS];
const unpack = (v: State): Stance => ({ p: [v[0], v[1], v[2]], yaw: v[3] / TURN, pitch: v[4] / TURN, fov: v[5] / LENS });

export type Walk = {
  seconds: number;
  /** Both floors are in sight on the stairs. */
  stairs: boolean;
  /** Where you are after so many seconds. */
  at(t: number): Stance;
  /** 0 to 1: how much of the way is behind you. */
  progress(t: number): number;
  /** For breaking off: which stretch this is, and how fast everything moves. */
  where(t: number): Where;
  speed(t: number): State;
};

export function plan(from: Stance, start: Where, to: Stance, zone: Zone, speed: State = [0, 0, 0, 0, 0, 0]): Walk {
  const via = onward(start, zone);
  const marks: (Stop | Zone)[] = [...via, zone];
  const where = marks.map((m, i) => (i ? between(marks[i - 1], m) : start));
  const points = [from.p, ...via.map((s) => s.p), to.p];
  const line = smoothLine(points, where);
  const coarse = smooth(headings(line, from.yaw, to.yaw), 6);
  const count = Math.max(line.length, coarse.length, 60);

  const pick = (list: number[], t: number) => {
    const x = t * (list.length - 1);
    const i = Math.min(list.length - 2, Math.floor(x));
    return lerp(list[i], list[i + 1], x - i);
  };
  const xs = [0, 1, 2].map((k) => (line.length > 1 ? line : [line[0], line[0]]).map((l) => l.p[k]));
  // look a little up or down the stairs, when looking along them
  const tilt = smooth(
    Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const [a, b] = [Math.max(0, t - 0.01), Math.min(1, t + 0.01)];
      const d = [0, 1, 2].map((k) => pick(xs[k], b) - pick(xs[k], a));
      const flat = Math.hypot(d[0], d[2]);
      const along = flat > 1e-4 ? Math.max(0, Math.cos(pick(coarse, t) - Math.atan2(d[0], -d[2]))) : 0;
      const climb = flat > 1e-4 ? Math.atan2(d[1], flat) * 0.5 * along : 0;
      const ends = Math.min(1, Math.min(t, 1 - t) / 0.2);
      return climb * ends + lerp(from.pitch, to.pitch, t);
    }),
    14,
  );
  const states = Array.from({ length: count }, (_, i): State => {
    const t = i / (count - 1);
    return pack({ p: [pick(xs[0], t), pick(xs[1], t), pick(xs[2], t)], yaw: pick(coarse, t), pitch: tilt[i], fov: lerp(from.fov, to.fov, t * t * (3 - 2 * t)) });
  });
  states[0] = pack(from);
  states[count - 1] = pack({ ...to, yaw: coarse[coarse.length - 1] });

  const miles = [0];
  for (let i = 1; i < count; i++) miles.push(miles[i - 1] + Math.hypot(...states[i].map((v, k) => v - states[i - 1][k])));
  const total = miles[count - 1];
  const locate = (m: number) => {
    let lo = 0;
    let hi = count - 1;
    while (hi - lo > 1) {
      const c = (lo + hi) >> 1;
      if (miles[c] <= m) lo = c;
      else hi = c;
    }
    return { i: lo, f: miles[hi] > miles[lo] ? Math.min(1, Math.max(0, (m - miles[lo]) / (miles[hi] - miles[lo]))) : 0 };
  };

  // Carry over what speed already goes this way; the rest is shed smoothly.
  const off = Math.max(1, miles.findIndex((m) => m > 1e-4));
  const ahead = states[off].map((v, k) => v - states[0][k]);
  const size = Math.hypot(...ahead) || 1;
  const first = Math.min(TOP_SPEED, total / RAMP / 1.5, Math.max(0, speed.reduce((s, v, k) => s + (v * ahead[k]) / size, 0)));
  const spare = speed.map((v, k) => v - (first * ahead[k]) / size) as State;
  // up to speed, along, and down again; a short way never reaches top speed
  const top = Math.max(first, Math.min(TOP_SPEED, total / RAMP - first / 2));
  const reached = Math.max(0.2, top);
  const cruise = Math.max(0, total - ((first + reached) / 2) * RAMP - (reached / 2) * RAMP) / reached;
  const rough = RAMP + cruise + RAMP;
  const ease = (x: number) => x ** 3 - x ** 4 / 2; // the area under a smoothstep
  const gone = (t: number) => {
    const up = Math.min(t, RAMP);
    let m = first * up + (reached - first) * RAMP * ease(up / RAMP);
    m += reached * Math.min(cruise, Math.max(0, t - RAMP));
    const down = Math.min(RAMP, Math.max(0, t - RAMP - cruise));
    return m + reached * (down - RAMP * ease(down / RAMP));
  };
  const all = gone(rough) || 1;
  const seconds = Math.max(rough, spare.some((v) => Math.abs(v) > 0.05) ? SHED : 0);
  const metres = (t: number) => (gone(Math.min(t, rough)) / all) * total;

  const state = (t: number): State => {
    const { i, f } = locate(metres(t));
    const j = Math.min(count - 1, i + 1);
    const left = t < SHED ? t * (1 - t / SHED) ** 2 : 0;
    return states[i].map((v, k) => lerp(v, states[j][k], f) + spare[k] * left) as State;
  };
  return {
    seconds,
    stairs: marks.some((m) => typeof m !== "string" && NEXT[m.chain] === "landing") || "chain" in start || start.room === "landing",
    at: (t) => unpack(t >= seconds ? states[count - 1] : state(Math.max(0, t))),
    progress: (t) => {
      // standing still, only the page beside you is moving
      if (total > 0.01) return metres(t) / total;
      const x = Math.min(1, t / seconds);
      return x * x * (3 - 2 * x);
    },
    where: (t) => {
      const { i } = locate(metres(t));
      return line[Math.round((i / (count - 1)) * (line.length - 1))].where;
    },
    speed: (t) => {
      const h = 0.004;
      const [a, b] = [state(Math.max(0, t - h)), state(Math.min(seconds, t + h))];
      return a.map((v, k) => (b[k] - v) / (Math.min(seconds, t + h) - Math.max(0, t - h))) as State;
    },
  };
}
