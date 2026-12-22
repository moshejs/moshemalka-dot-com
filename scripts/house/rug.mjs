// Draws the living room rug, which no scan covers.
import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch();
const page = await browser.newPage();
const draw = (fn) => page.evaluate(fn).then((u) => Buffer.from(u.split(",")[1], "base64"));
const rug = await draw(() => {
  // cream wool with faded rose-brown glyphs: the floor is cut into uneven
  // plots and each gets a comb, a key, a ladder and so on
  const W = 1024, H = 1400;
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  let s = 41; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#e6ddd0"; g.fillRect(0, 0, W, H);
  let ink = "#94796a";
  const blk = (x, y, w, h) => { // a bar with soft, hand-cut edges
    const q = Math.min(9, w * .4, h * .4), p = [];
    const side = (x0, y0, x1, y1) => { const n = Math.max(2, Math.hypot(x1 - x0, y1 - y0) / 16); for (let i = 0; i <= n; i++) p.push([x0 + (x1 - x0) * i / n + (r() - .5) * 4, y0 + (y1 - y0) * i / n + (r() - .5) * 4]); };
    side(x + q, y, x + w - q, y); side(x + w, y + q, x + w, y + h - q); side(x + w - q, y + h, x + q, y + h); side(x, y + h - q, x, y + q);
    g.fillStyle = ink; g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill();
  };
  const T = 27; // how thick the glyphs are drawn
  const glyphs = [
    (w, h) => { blk(0, 0, w, T); const n = Math.max(3, Math.round(w / 52)); for (let i = 0; i < n; i++) blk(i * (w - T) / (n - 1), T - 4, T, (h - T) * (i % 2 ? .62 : 1)); }, // comb
    (w, h) => { blk(0, 0, T, h); for (const y of [0, (h - T) / 2, h - T]) blk(0, y, w, T); }, // E
    (w, h) => { blk(0, 0, w, T); blk(w - T, 0, T, h); blk(0, h - T, w, T); blk(0, h * .4, T, h * .6); blk(0, h * .4, w * .62, T); }, // key
    (w, h) => { const n = Math.max(3, Math.round(h / 46)); for (let i = 0; i < n; i++) blk(i % 3 === 1 ? w * .16 : 0, i * (h - T * .8) / (n - 1), w * (i % 3 === 1 ? .84 : .92), T * .8); }, // ladder
    (w, h) => { blk(0, 0, w, T); blk(0, h - T, w, T); blk(0, 0, T, h); blk(w - T, 0, T, h); blk(w * .36, h * .34, w * .28, h * .32); }, // box in a box
    (w, h) => { blk(0, 0, T * 1.3, h); blk(w - T * 1.3, 0, T * 1.3, h); blk(0, (h - T) / 2, w, T * 1.2); }, // H
    (w, h) => { blk(0, 0, w, h * .36); const n = Math.max(3, Math.round(w / 40)); for (let i = 0; i < n; i++) blk(i * (w - 15) / (n - 1), h * .5, 15, h * .5); }, // slab over dashes
    (w, h) => { blk(0, 0, w * .44, h * .46); blk(w * .56, 0, w * .44, T); blk(w * .56, h * .3, w * .44, T); blk(0, h * .6, w, T); blk(w * .3, h - T, w * .7, T); },
  ];
  let last = -1;
  const plot = (x, y, w, h) => {
    if (w > 330 || (w > 210 && w >= h && r() > .25)) { const k = w * (.36 + r() * .28); plot(x, y, k, h); plot(x + k, y, w - k, h); return; }
    if (h > 290 || (h > 200 && r() > .4)) { const k = h * (.36 + r() * .28); plot(x, y, w, k); plot(x, y + k, w, h - k); return; }
    let i; do i = Math.floor(r() * glyphs.length); while (i === last); last = i;
    ink = r() < .28 ? "#b9a193" : r() < .5 ? "#a08779" : "#8f7566";
    const m = 11, gw = w - m * 2, gh = h - m * 2;
    g.save(); g.translate(x + m, y + m);
    if (r() < .35) { g.translate(gw, gh); g.rotate(Math.PI); }
    if (gh > gw * 1.35) { g.translate(gw, 0); g.rotate(Math.PI / 2); glyphs[i](gh, gw); } else glyphs[i](gw, gh);
    g.restore();
  };
  // no plain grid: four fields of different shapes, with long broken bars between
  plot(22, 22, 600, 400); plot(622, 22, 380, 640);
  plot(22, 492, 380, 500); plot(402, 730, 600, 370);
  plot(22, 1062, 980, 318);
  ink = "#8f7566"; blk(30, 432, 330, 24); blk(384, 440, 226, 34); blk(422, 494, 26, 214); blk(474, 494, 22, 150); blk(522, 500, 86, 92); blk(520, 620, 92, 24);
  ink = "#a08779"; blk(440, 678, 540, 26); blk(30, 1006, 250, 30); blk(306, 1010, 74, 26);
  // worn: cream comes up through the colour in threads across the rug
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(235,225,208,${r() * .3})`; g.fillRect(r() * W, r() * H, 30 + r() * 180, 1 + r() * 2); }
  for (let y = 0; y < H; y += 4) { g.fillStyle = `rgba(${r() > .5 ? "120,90,60" : "255,250,240"},${r() * .07})`; g.fillRect(0, y, W, 4); }
  g.strokeStyle = "#8a7365"; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
  const d = g.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * 26; for (let k = 0; k < 3; k++) d.data[i + k] += n; } g.putImageData(d, 0, 0);
  return c.toDataURL("image/png");
});
await browser.close();
await sharp(rug).jpeg({ quality: 95 }).toFile(".house-assets/tex/rug.jpg");
await sharp(rug).webp({ quality: 80 }).toFile("public/house/tex/rug.webp");
