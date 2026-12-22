import { FLOOR2 } from "@/lib/house";
import type { Picture } from "../pictures";

/** The living room, the stairs and the hall. */
export const LIVING: Picture[] = [
  { url: "/moshe.jpg", w: 0.4, h: 0.52, at: [0.08, 1.58, -3.182], turn: 0, floor: "down", level: 0.85 },
  { url: "/house/wall/couch.webp", w: 1.3, h: 0.8125, at: [-2.377, 1.62, -1.2], turn: Math.PI / 2, floor: "down", level: 0.95 },
  { url: "/house/wall/cabinet.webp", w: 0.5, h: 0.68, at: [-2.377, 1.72, 1.15], turn: Math.PI / 2, floor: "down", level: 0.85 },
  // along the hall upstairs, in the frames of scripts/house/landing.py: more of his photographs, from /places (hall.webp is /places/milan.webp cut to 3:2)
  { url: "/places/paris-640.webp", w: 0.42, h: 0.6, at: [0.4455, FLOOR2 + 1.5, 1.1], turn: Math.PI / 2, floor: "up", level: 0.9 },
  { url: "/places/london-640.webp", w: 0.45, h: 0.6, at: [0.4455, FLOOR2 + 1.5, 2.2], turn: Math.PI / 2, floor: "up", level: 0.9 },
  { url: "/places/antigua-640.webp", w: 0.4, h: 0.6, at: [0.4455, FLOOR2 + 1.5, 3.3], turn: Math.PI / 2, floor: "up", level: 0.9 },
  { url: "/house/wall/hall.webp", w: 0.75, h: 0.5, at: [2.3845, FLOOR2 + 1.5, 3.05], turn: -Math.PI / 2, floor: "up", level: 0.9 },
];
