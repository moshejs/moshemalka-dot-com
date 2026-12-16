import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { DOORS, FLOOR2, LIBRARY, ROOMS, SPOTS, VIEWS, poseOf, project, route, viewFor, type Zone } from "./house";

const root = join(__dirname, "..");

describe("the house", () => {
  it.each(SPOTS)("$object opens something that exists", ({ href }) => {
    const [path, hash = ""] = href.split("#");
    expect(viewFor(path, hash && `#${hash}`)).not.toBeNull();
    if (href === LIBRARY) return expect(existsSync(join(root, "pages/study/index.tsx"))).toBe(true);
    if (path === "/") return expect(ROOMS.map((r) => r.href)).toContain(href);
    const file = join(root, "pages", `${path}.tsx`);
    expect(existsSync(file)).toBe(true);
    if (hash) expect(readFileSync(file, "utf8")).toContain(`id="${hash}"`);
  });

  it("walks to the view its page is seen from", () => {
    for (const s of SPOTS) {
      if (s.id === "stairs") continue;
      const [path, hash = ""] = s.href.split("#");
      expect(viewFor(path, hash && `#${hash}`)).toBe(s.id);
      expect(VIEWS[s.id].room).toBe(s.room);
    }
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
    const zones: Zone[] = ["living", "den", "bedroom"];
    for (const a of zones) for (const b of zones) if (a !== b) expect(route(a, b).length).toBeGreaterThan(0);
  });

  it("has a door to the library and to every room", () => {
    const doors: string[] = DOORS.map((d) => d.href);
    expect(doors).toContain(LIBRARY);
    for (const r of ROOMS) expect(doors).toContain(r.href);
  });

  // Nothing that locates a home may reach the scene or its copy.
  it("says nothing that locates the home", () => {
    const files = ["lib/house.ts", "components/home/House.tsx", "components/home/scene.ts", "scripts/house/rooms.py", "scripts/house/kit.py", "pages/index.tsx", "pages/life.tsx"];
    const locating = /\b(avenue|ave|apt|apartment \d|unit \d|tax lot|(?<![.#])\d{5})\b/i;
    for (const f of files) expect(readFileSync(join(root, f), "utf8")).not.toMatch(locating);
  });
});
