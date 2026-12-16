/**
 * The books on the living-room shelf, and which one a point on the screen is
 * over. No 3D library needed, so the still picture answers too.
 */
import type { Pose, Vec3 } from "./house";

/** A book's box in the house, in metres: its spine is at x, its foot at y, its middle at z. */
export type Shelved = { id: string; x: number; y: number; z: number; t: number; h: number; d: number };

const unit = (v: number[]) => {
  const l = Math.hypot(...v) || 1;
  return v.map((n) => n / l);
};

/** The way you look through a point given in frame heights from the centre (x right, y down). */
export function rayAt(pose: Pose, x: number, y: number): Vec3 {
  const f = unit(pose.lookAt.map((n, i) => n - pose.position[i]));
  const r = unit([-f[2], 0, f[0]]);
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const k = 2 * Math.tan((pose.fov * Math.PI) / 360);
  return unit(f.map((n, i) => n + r[i] * x * k - u[i] * y * k)) as unknown as Vec3;
}

/** The first book a line from `from` along `dir` meets. */
export function bookOn(books: Shelved[], from: Vec3, dir: Vec3): Shelved | null {
  let best: Shelved | null = null;
  let near = Infinity;
  for (const b of books) {
    const box: [number, number][] = [[b.x, b.x + b.d], [b.y, b.y + b.h], [b.z - b.t / 2, b.z + b.t / 2]];
    let t0 = 0;
    let t1 = near;
    for (let i = 0; i < 3 && t0 <= t1; i++) {
      const a = (box[i][0] - from[i]) / dir[i];
      const c = (box[i][1] - from[i]) / dir[i];
      t0 = Math.max(t0, Math.min(a, c));
      t1 = Math.min(t1, Math.max(a, c));
    }
    if (t0 <= t1) {
      near = t0;
      best = b;
    }
  }
  return best;
}

/** As bookOn, for a screen point; a fingertip may land `slack` frame heights off. */
export function bookAt(books: Shelved[], pose: Pose, x: number, y: number, slack = 0): Shelved | null {
  const tries = slack ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] : [[0, 0]];
  for (const [i, j] of tries) {
    const b = bookOn(books, pose.position, rayAt(pose, x + i * slack, y + j * slack));
    if (b) return b;
  }
  return null;
}
