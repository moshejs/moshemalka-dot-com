import { FLOOR2 } from "@/lib/house";
import type { Picture } from "../pictures";

/** Three squares of green water, cut from his photograph of Punta Cana. */
export const BEDROOM: Picture[] = [0.42, 0.8, 1.18].map((x, i) => ({
  url: `/house/wall/bedroom-${i + 1}.webp`,
  w: 0.2,
  h: 0.2,
  at: [x, FLOOR2 + 1.5, -3.179],
  turn: 0,
  floor: "up",
  level: 0.85,
}));
