import solid from "@/scripts/walk-solid.json";
import { VIEWS, poseOf, type Vec3, type ViewId, type Zone } from "./house";
import { TOP_SPEED, TOP_TURN, plan, type Stance } from "./walk";

const views = Object.keys(VIEWS) as ViewId[];
const stance = (id: ViewId, shape: "wide" | "tall" = "wide"): Stance => {
  const { position: p, lookAt: l, fov } = poseOf(id, shape);
  const d = [l[0] - p[0], l[1] - p[1], l[2] - p[2]];
  return { p, yaw: Math.atan2(d[0], -d[2]), pitch: Math.asin(d[1] / Math.hypot(...d)), fov };
};
const zone = (id: ViewId): Zone => VIEWS[id].zone;
const go = (a: ViewId, b: ViewId, shape: "wide" | "tall" = "wide") => plan(stance(a, shape), { room: zone(a) }, stance(b, shape), zone(b));
const turned = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** What stands in the way at eye height, from docs/HOUSE-PLAN.md; scripts/walk-check.mjs uses the same list. */
const SOLID = solid as unknown as [string, Vec3, Vec3][];
const inside = (p: Vec3) => SOLID.find(([, lo, hi]) => p.every((v, k) => v > lo[k] && v < hi[k]))?.[0];

/** Sample a walk, checking the rules that make it feel like walking. */
function check(name: string, w: ReturnType<typeof plan>, upTo = w.seconds, limit = TOP_TURN * 1.12) {
  let was = w.at(0);
  const h = 1 / 60;
  for (let t = h; t < upTo; t += h) {
    const is = w.at(t);
    const hit = inside(is.p);
    if (hit) throw new Error(`${name}: in the ${hit} at ${is.p.map((v) => v.toFixed(2))}, ${t.toFixed(2)} s`);
    const v = Math.hypot(...is.p.map((x, k) => x - was.p[k])) / h;
    if (v > TOP_SPEED * 1.5) throw new Error(`${name}: ${v.toFixed(1)} m/s at ${t.toFixed(2)} s`);
    const turn = turned(is.yaw, was.yaw) / h;
    if (turn > limit) throw new Error(`${name}: turning ${turn.toFixed(2)} rad/s at ${t.toFixed(2)} s`);
    was = is;
  }
}

describe("walking", () => {
  it("goes from every view to every other without hitting or spinning", () => {
    for (const shape of ["wide", "tall"] as const)
      for (const a of views) for (const b of views) if (a !== b) check(`${a} to ${b}, ${shape}`, go(a, b, shape));
  });

  it("starts where you are and ends exactly at the view, at rest", () => {
    for (const a of views)
      for (const b of views) {
        if (a === b) continue;
        const w = go(a, b);
        const [from, to, s, e] = [stance(a), stance(b), w.at(0), w.at(w.seconds)];
        from.p.forEach((v, k) => expect(s.p[k]).toBeCloseTo(v, 5));
        to.p.forEach((v, k) => expect(e.p[k]).toBeCloseTo(v, 5));
        expect(turned(e.yaw, to.yaw)).toBeLessThan(1e-6);
        expect(e.fov).toBeCloseTo(to.fov, 5);
        expect(Math.hypot(...w.speed(w.seconds).slice(0, 3))).toBeLessThan(0.15);
        expect(w.seconds).toBeLessThan(6.5);
      }
  });

  it("comes downstairs facing the room, not the kitchen", () => {
    for (const from of ["den", "bedroom"] as const) {
      const w = go(from, "living");
      for (let t = 0; t < w.seconds; t += 0.02) {
        const s = w.at(t);
        // off the stairs, and from there on
        if (s.p[1] < 2 && s.p[1] > 0) expect(turned(s.yaw, stance("living").yaw)).toBeLessThan(1);
      }
    }
  });

  it("can be broken off anywhere for anywhere else", () => {
    const rooms: ViewId[] = ["living", "entry", "kitchen", "library", "den", "bedroom"];
    for (const a of rooms)
      for (const b of rooms)
        for (const c of rooms) {
          if (a === b || b === c) continue;
          const one = go(a, b);
          for (const f of [0.2, 0.5, 0.8]) {
            const t = one.seconds * f;
            const [is, v] = [one.at(t), one.speed(t)];
            const two = plan(is, one.where(t), stance(c), zone(c), v);
            const s = two.at(0);
            is.p.forEach((x, k) => expect(s.p[k]).toBeCloseTo(x, 6));
            // no jolt: the first instant moves as the last one did
            two.speed(0).forEach((x, k) => {
              if (Math.abs(x - v[k]) > 0.45) throw new Error(`${a}-${b}-${c} at ${f}: ${k} went from ${v[k]} to ${x}`);
            });
            check(`${a} to ${b}, then ${c} at ${f}`, two, two.seconds, TOP_TURN * 1.5);
          }
        }
  });
});
