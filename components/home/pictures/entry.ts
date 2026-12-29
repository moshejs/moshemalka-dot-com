import type { Picture } from "../pictures";

/** The front door and the kitchen. Kandinsky's "Composition 8" (1923, public domain), a print leaning on the ledge. */
export const ENTRY: Picture[] = [
  { url: "/house/wall/kandinsky.webp", w: 0.54, h: 0.378, at: [2.347, 1.8479, 4.73], turn: -Math.PI / 2, lean: 0.1891, floor: "down", level: 0.9 },
  // The love letter, flat on the counter and turned to whoever walks in, with its envelope over the foot of it.
  { url: "/house/wall/love-letter.webp", w: 0.13, h: 0.18, at: [0.175, 0.9312, 4.235], turn: 2.5, lean: Math.PI / 2, floor: "down", level: 0.72 },
  { url: "/house/wall/love-envelope.webp", w: 0.15, h: 0.1033, at: [0.235, 0.933, 4.125], turn: 2.72, lean: Math.PI / 2, floor: "down", level: 0.72 },
];
