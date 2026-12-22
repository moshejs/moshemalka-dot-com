import { FLOOR2 } from "@/lib/house";
import type { Picture } from "../pictures";

/** The den: his travel photographs, two rows of three, and his name painting. */
export const DEN: Picture[] = [
  ...Array.from(
    { length: 6 },
    (_, i): Picture => ({
      url: `/house/wall/den-${i + 1}.webp`,
      w: 0.82,
      h: 0.5125,
      at: [-2.377, FLOOR2 + (i < 3 ? 1.8 : 1.15), 5.06 + (i % 3) * 0.95],
      turn: Math.PI / 2,
      floor: "up",
      level: 0.95,
    }),
  ),
  // each letter of his name an animal, on its yellow mount, over the screens
  { url: "/house/wall/moshe-painting.webp", w: 1.3, h: 0.417, at: [-0.55, FLOOR2 + 1.87, 7.78], turn: Math.PI, floor: "up", level: 0.95 },
];
