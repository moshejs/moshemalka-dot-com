// Where each real book stands on the living-room shelf, so the site can tell
// which one you point at. Follows library() in rooms.py: change both together.
import { readFileSync, writeFileSync } from "node:fs";

const [BACK, Z0, Z1, ROW_H, DEPTH, BASE, BAYS] = [2.4, -3.14, -0.8, 0.385, 0.31, 0.09, 3];
function shelve() {
  const { books } = JSON.parse(readFileSync("data/library.json", "utf8"));
  const sizes = JSON.parse(readFileSync(".house-assets/books.json", "utf8"));
  if (books.length !== sizes.length) throw new Error("run spines.mjs first");
  const bw = (Z1 - Z0) / BAYS;
  const slots = [2, 3, 1, 4].flatMap((r) => Array.from({ length: BAYS }, (_, b) => [r, b]));
  let k = 0;
  let used = 0;
  const n = (v) => +v.toFixed(4);
  return sizes.map(({ t, h: tall, d }, i) => {
    const h = Math.min(tall, ROW_H - 0.06);
    const gap = [0.05, 0.16, 0.1][k % 3];
    if (used + t > bw - 0.05 - gap && k < slots.length - 1) {
      k++;
      used = 0;
    }
    const [row, bay] = slots[k];
    const z = Z0 + bay * bw + 0.022 + used + t / 2;
    used += t + 0.0012;
    return { id: books[i].id, x: n(BACK - DEPTH + 0.045 + ((i * 7) % 5) * 0.003), y: n(BASE + row * ROW_H + 0.015), z: n(z), t: n(t), h: n(h), d: n(d) };
  });
}
const shelf = shelve();
writeFileSync("data/shelf.json", `[\n${shelf.map((b) => "  " + JSON.stringify(b)).join(",\n")}\n]\n`);
console.log(shelf.length, "books placed");
