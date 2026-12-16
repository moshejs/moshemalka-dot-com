// Draws the two painted surfaces the scans don't cover: the rug and the open book.
import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch();
const page = await browser.newPage();
const draw = (fn) => page.evaluate(fn).then((u) => Buffer.from(u.split(",")[1], "base64"));
const rug = await draw(() => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1400; const g = c.getContext("2d");
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#e4d9c6"; g.fillRect(0, 0, 1024, 1400);
  // dye that took unevenly, in bands, the way hand-spun wool does
  for (let y = 0; y < 1400; y += 5) { g.fillStyle = `rgba(${r() > .5 ? "120,90,60" : "255,250,240"},${r() * .07})`; g.fillRect(0, y, 1024, 5); }
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const wob = (x0, y0, x1, y1, w, col) => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40; p.push([x0 + (x1 - x0) * t + (r() - .5) * 5, y0 + (y1 - y0) * t + (r() - .5) * 5]); } line(p, w, col); };
  for (let i = -6; i < 5; i++) { const x = i * 290; wob(x, 0, x + 1450, 1400, 9, "#5d4936"); wob(x + 1450, 0, x, 1400, 9, "#4b3a2d"); }
  g.strokeStyle = "#4b3a2d"; g.lineWidth = 9; g.strokeRect(34, 34, 956, 1332); g.lineWidth = 3; g.strokeRect(54, 54, 916, 1292);
  const d = g.getImageData(0, 0, 1024, 1400); for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * 34; for (let k = 0; k < 3; k++) d.data[i + k] += n; } g.putImageData(d, 0, 0);
  return c.toDataURL("image/png");
});
const book = await draw(() => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 680; const g = c.getContext("2d");
  g.fillStyle = "#efe4cd"; g.fillRect(0, 0, 1024, 680);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const x0 of [70, 572]) { g.fillStyle = "#3b2c20"; for (let k = 0; k < 2; k++) for (let y = 0; y < 26; y++) { const w = y % 9 === 8 ? 60 + r() * 60 : 176; g.globalAlpha = .62; let x = x0 + k * 198 + (176 - w); while (x < x0 + k * 198 + 170) { const t = 6 + r() * 20; g.fillRect(x, 84 + y * 20, Math.min(t, x0 + k * 198 + 176 - x), 7); x += t + 6; } } g.globalAlpha = 1; g.fillRect(x0 + 130, 44, 120, 14); }
  const m = g.createLinearGradient(430, 0, 594, 0); m.addColorStop(0, "rgba(70,40,20,0)"); m.addColorStop(.5, "rgba(50,28,14,.6)"); m.addColorStop(1, "rgba(70,40,20,0)"); g.fillStyle = m; g.fillRect(430, 0, 164, 680);
  return c.toDataURL("image/png");
});
await browser.close();
for (const [n, b] of [["rug", rug], ["openbook", book]]) { await sharp(b).jpeg({ quality: 95 }).toFile(`.house-assets/tex/${n}.jpg`); await sharp(b).webp({ quality: 80 }).toFile(`public/house/tex/${n}.webp`); }
