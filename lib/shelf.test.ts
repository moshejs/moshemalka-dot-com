import library from "@/data/library.json";
import shelf from "@/data/shelf.json";
import { poseOf, project } from "./house";
import { bookAt } from "./shelf";

describe("the shelf", () => {
  it("holds every book in the library, once, in order", () => {
    expect(shelf.map((b) => b.id)).toEqual(library.books.map((b) => b.id));
  });

  it("never has two books in the same place", () => {
    for (let i = 1; i < shelf.length; i++) {
      const [a, b] = [shelf[i - 1], shelf[i]];
      if (a.y === b.y && b.z > a.z) expect(b.z - a.z).toBeGreaterThan((a.t + b.t) / 2);
    }
  });

  // the point you click is worked back from the camera, so check the round trip
  it.each(["wide", "tall"] as const)("finds the book whose spine is under the pointer (%s)", (shape) => {
    const pose = poseOf("library", shape);
    for (const b of shelf) {
      const p = project([b.x, b.y + b.h / 2, b.z], pose)!;
      expect(bookAt(shelf, pose, p.x, p.y)?.id).toBe(b.id);
    }
  });

  it("finds nothing where there is no book", () => {
    expect(bookAt(shelf, poseOf("library", "wide"), 0, -0.49)).toBeNull();
  });
});
