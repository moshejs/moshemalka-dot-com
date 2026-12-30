import type { Floor } from "@/lib/house";
import { BEDROOM } from "./pictures/bedroom";
import { DEN } from "./pictures/den";
import { ENTRY } from "./pictures/entry";
import { LIVING } from "./pictures/living";

/**
 * What hangs on the walls, and the love letter on the counter. The frames are modelled in scripts/house; the images
 * in them are put up live by ./scene, so a picture can change without baking
 * the house again. Each area lists its own in ./pictures.
 */
export type Picture = {
  url: string;
  /** Size of the image itself, in metres. */
  w: number;
  h: number;
  /** Its centre: 2 mm in front of the frame's backing in the model. */
  at: [number, number, number];
  /** Which way it faces: 0 is +z, π/2 is +x, -π/2 is -x, π is -z. */
  turn: number;
  /** Leaning back against the wall, in radians. */
  lean?: number;
  floor: Floor;
  /** How brightly it is lit by the lamps, about 0.85 to 0.95. */
  level: number;
};

export const PICTURES: Picture[] = [...ENTRY, ...LIVING, ...DEN, ...BEDROOM];
