import { HASHES } from "./still";
import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";
import { DOORS, FLOOR2, LIBRARY, ROOMS, SPOTS, STANDS, VIEWS, floorOf, leaves, poseOf, project, route, viewFor, type Vec3, type ViewId, type Zone } from "./house";

const root = join(__dirname, "..");

describe("the house", () => {
  const inside = SPOTS.filter((s) => !leaves(s.href));

  it("leaves the house only for his own projects", () => {
    for (const s of SPOTS.filter((s) => leaves(s.href))) expect(new URL(s.href).hostname).toMatch(/\.quentin\.software$/);
  });

  it.each(inside)("$object opens something that exists", ({ href }) => {
    const [path, hash = ""] = href.split("#");
    expect(viewFor(path, hash && `#${hash}`)).not.toBeNull();
    if (href === LIBRARY) return expect(existsSync(join(root, "pages/study/index.tsx"))).toBe(true);
    if (path === "/") return expect([...ROOMS, ...STANDS].map((r) => r.href)).toContain(href);
    const file = join(root, "pages", `${path}.tsx`);
    expect(existsSync(file)).toBe(true);
    if (hash) expect(readFileSync(file, "utf8")).toContain(`id="${hash}"`);
  });

  it("walks to the view its page is seen from", () => {
    for (const s of inside) {
      if (s.id === "stairs" || s.id === "letter") continue;
      const [path, hash = ""] = s.href.split("#");
      expect(viewFor(path, hash && `#${hash}`)).toBe(s.id);
      expect(VIEWS[s.id].room).toBe(s.room);
    }
  });

  it("gives every spot its own name", () => {
    const ids = SPOTS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(SPOTS.map((s) => s.href)).size).toBe(ids.length);
  });

  it("puts every label inside a 16:10 screen", () => {
    for (const s of SPOTS) {
      const p = project(s.at, poseOf(s.room, "wide"));
      expect([s.id, p && Math.abs(p.x) < 0.76 && Math.abs(p.y) < 0.46]).toEqual([s.id, true]);
    }
  });

  // a phone sees a slice of the room: there must be something to tap in it
  it.each(ROOMS.map((r) => r.id))("shows a label in the %s on a phone without dragging", (room) => {
    const seen = SPOTS.filter((s) => s.room === room).filter((s) => {
      const p = project(s.at, poseOf(room, "tall"));
      return p && Math.abs(p.x) < 0.2 && Math.abs(p.y) < 0.4;
    });
    expect(seen.length).toBeGreaterThan(0);
  });

  it("takes the stairs between floors, and the same way back", () => {
    const up = route("living", "den");
    const down = route("den", "living");
    expect(down).toEqual([...up].reverse());
    expect(up[0][1]).toBeLessThan(FLOOR2);
    expect(up[up.length - 1][1]).toBeGreaterThan(FLOOR2 + 1);
    expect(route("den", "den")).toEqual([]);
    const zones: Zone[] = ["entry", "kitchen", "living", "den", "bedroom"];
    for (const a of zones) for (const b of zones) if (a !== b) expect(route(a, b).length).toBeGreaterThan(0);
  });

  // Walking, you go round things: at eye height, what is in the way is this.
  it("never walks through the stairs, the fridge, the cupboards or a wall", () => {
    const solid: [string, Vec3, Vec3][] = [
      ["stairs", [1.44, 0, 1.2], [2.4, 2.65, 3.4]],
      ["fridge", [-2.4, 0, 4.1], [-1.62, 1.85, 4.95]],
      ["cupboards", [-2.4, 1.35, 5.3], [0.2, 2.65, 5.7]],
      ["stools and counter", [-0.5, 0, 3.9], [0.8, 1.15, 5.7]],
      ["front wall", [-2.5, 0, 5.6], [2.5, 2.65, 5.8]],
      ["bookcase", [2.05, 0, -3.2], [2.4, 2.1, -0.75]],
      ["hall wall", [0.33, 2.95, 0.41], [0.43, 5.45, 4.25]],
    ];
    const views = Object.keys(VIEWS) as ViewId[];
    for (const a of views)
      for (const b of views)
        for (const shape of ["wide", "tall"] as const) {
          const way = [poseOf(a, shape).position, ...route(VIEWS[a].zone, VIEWS[b].zone), poseOf(b, shape).position];
          for (let i = 1; i < way.length; i++)
            for (let t = 0; t <= 1; t += 0.02) {
              const p = way[i - 1].map((v, k) => v + (way[i][k] - v) * t);
              const hit = solid.find(([, lo, hi]) => p.every((v, k) => v > lo[k] && v < hi[k]));
              expect([a, b, shape, hit?.[0]]).toEqual([a, b, shape, undefined]);
            }
        }
  });

  it("knows which floor each room is on", () => {
    for (const v of Object.values(VIEWS)) expect(floorOf(v.zone)).toBe(v.position[1] > FLOOR2 ? "up" : "down");
  });

  it("has a way back from every place to stand", () => {
    for (const s of STANDS) {
      expect(viewFor("/", s.href.slice(1))).toBe(s.id);
      expect(HASHES).toContain(s.href.slice(1));
      expect(viewFor("/", s.back.href.slice(1))).toBe(VIEWS[s.id].room);
    }
  });

  it("has a door to the library and to every room", () => {
    const doors: string[] = DOORS.map((d) => d.href);
    expect(doors).toContain(LIBRARY);
    for (const r of ROOMS) expect(doors).toContain(r.href);
  });

  // Nothing that locates a home may reach the scene or its copy.
  it("says nothing that locates the home", () => {
    const all = (dir: string, ext: RegExp) => readdirSync(join(root, dir)).filter((f) => ext.test(f)).map((f) => `${dir}/${f}`);
    const files = [
      "lib/house.ts",
      "lib/opens.ts",
      "lib/daylight.ts",
      "docs/HOUSE-PLAN.md",
      "scripts/house/README.md",
      "scripts/house/materials.json",
      ...["index", "life", "contact"].map((p) => `pages/${p}.tsx`),
      ...["House.tsx", "scene.ts", "opens.ts", "pictures.ts"].map((f) => `components/home/${f}`),
      ...all("components/home/pictures", /\.ts$/),
      ...all("scripts/house/materials", /\.json$/),
      // every room as it is built; bake.py only packs numbers
      ...all("scripts/house", /\.py$/).filter((f) => !f.endsWith("/bake.py")),
      ...all("scripts/house", /^(art|rug).*\.mjs$/),
    ];
    for (const f of ["common", "rooms", "entry", "kitchen", "livingroom", "landing", "den", "bedroom"]) expect(files).toContain(`scripts/house/${f}.py`);
    // 16807 is the multiplier of the small random generator the scripts share
    const locating = /\b(avenue|ave|apt|apartment \d|unit \d|tax lot|(?<![.#])(?!16807\b)\d{5})\b/i;
    for (const f of files) expect([f, readFileSync(join(root, f), "utf8").match(locating)?.[0]]).toEqual([f, undefined]);
  });
});
