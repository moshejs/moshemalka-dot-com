import { readFileSync } from "fs";
import { join } from "path";
import { gunzipSync } from "zlib";
import { poseOf, project, viewFor, type Vec3 } from "./house";
import { OPENS, OPEN_AT, opensAt, pick, spotOf } from "./opens";

const aim = (from: Vec3, to: Vec3): Vec3 => {
  const d = to.map((v, k) => v - from[k]);
  const l = Math.hypot(...d);
  return [d[0] / l, d[1] / l, d[2] / l];
};

describe("things that open", () => {
  it("are found by a pointer on their own button, from everywhere they can be used", () => {
    for (const o of OPENS)
      for (const view of new Set([...o.from, ...(o.up?.from ?? [])]))
        for (const shape of ["wide", "tall"] as const) {
          const pose = poseOf(view, shape);
          const at = spotOf(o, view);
          const p = project(at, pose);
          if (!p || Math.abs(p.y) > 0.47 || Math.abs(p.x) > (shape === "wide" ? 0.8 : 0.23)) continue;
          expect([o.id, view, shape, pick(view, pose.position, aim(pose.position, at))?.id]).toEqual([o.id, view, shape, o.id]);
        }
  });

  it("can each be reached on a wide screen", () => {
    for (const o of OPENS) {
      if (o.id === "balcony") continue; // you are outside, with your back to it
      const seen = o.from.some((v) => {
        const p = project(o.at, poseOf(v, "wide"));
        return p && Math.abs(p.x) < 0.78 && Math.abs(p.y) < 0.47;
      });
      expect([o.id, seen]).toEqual([o.id, true]);
    }
  });

  it("are walked up to where they can be used", () => {
    for (const o of OPENS) if (o.up) expect(o.from).toContain(viewFor("/", o.up.href.slice(1)));
    for (const [view, ids] of Object.entries(OPEN_AT)) for (const id of ids) expect(OPENS.find((o) => o.id === id)!.from).toContain(view);
    expect(opensAt("bedroom")).toEqual([]);
  });

  it("move parts that were baked apart, and leave none behind", () => {
    const baked = (["down", "up"] as const).flatMap((floor) => {
      const b = gunzipSync(readFileSync(join(__dirname, "..", "public", "house", `${floor}.bin`)));
      return (JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()).groups as { part?: string }[]).flatMap((g) => g.part ?? []);
    });
    const moved = [...OPENS.flatMap((o) => o.moves.map((m) => m.part)), "fork", "bread"];
    expect([...new Set(baked)].sort()).toEqual(moved.sort());
  });
});
