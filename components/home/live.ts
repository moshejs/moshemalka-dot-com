import type { House } from "./mount";

/** The running 3D house, for a page that wants to touch something in it. */
let house: House | null = null;
const waiting = new Set<() => void>();

export const liveHouse = () => house;
export function setLiveHouse(h: House | null) {
  house = h;
  waiting.forEach((f) => f());
}
export function onLiveHouse(f: () => void) {
  waiting.add(f);
  return () => void waiting.delete(f);
}
