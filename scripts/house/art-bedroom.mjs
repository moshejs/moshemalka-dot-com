// Draws the bedroom's own surfaces: the quilting, the honeycomb throw, the
// curtain's line, and one sheet of small things (clock face, marble, bee, leaf).
// The three sea prints are cut from the owner's own photograph in public/places.
import { chromium } from "playwright";
import sharp from "sharp";

const OUT = [".house-assets/tex", "public/house/tex"];
const save = async (img, name, quality = 80) => {
  const png = await img.png().toBuffer();
  await sharp(png).jpeg({ quality: 95 }).toFile(`${OUT[0]}/${name}.jpg`);
  await sharp(png).webp({ quality }).toFile(`${OUT[1]}/${name}.webp`);
};

/** A tiling height field, in texels, as a normal map (green up, like the scans). */
const normals = (n, h) => {
  const px = Buffer.alloc(n * n * 3);
  const H = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = h(x / n, y / n);
  const at = (x, y) => H[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = [(at(x - 1, y) - at(x + 1, y)) / 2, (at(x, y + 1) - at(x, y - 1)) / 2, 1];
      const l = Math.hypot(...v);
      v.forEach((c, i) => (px[(y * n + x) * 3 + i] = Math.round((c / l / 2 + 0.5) * 255)));
    }
  return sharp(px, { raw: { width: n, height: n, channels: 3 } });
};
const grey = (n, f) => {
  const px = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px.fill(Math.round(255 * Math.max(0, Math.min(1, f(x / n, y / n)))), (y * n + x) * 3, (y * n + x) * 3 + 3);
  return sharp(px, { raw: { width: n, height: n, channels: 3 } });
};
const T = Math.PI * 2;

// quilting: long wavy seams, the cloth puffed between them and puckered along them
const seam = (u, v) => {
  const p = (v + 0.07 * Math.sin(u * T) + 0.025 * Math.sin(u * T * 2 + 1)) * 4;
  return Math.abs(p - Math.round(p)) * 2; // 0 on a seam, 1 half way between
};
await save(normals(1024, (u, v) => {
  const s = seam(u, v);
  const pucker = Math.sin(u * T * 46 + Math.sin(v * T * 3) * 3) * Math.exp(-s * 7) * 0.45;
  return 30 * Math.pow(Math.sin(s * Math.PI / 2), 0.5) + pucker + 0.7 * Math.sin((u * 3 + v * 5) * T + 2 * Math.sin(u * T * 2));
}), "bed-quilt-nor");
await save(grey(256, () => 0.94), "bed-quilt-rough");

// the throw: offset rows of soft knots with a dark hollow between them
const knot = (u, v) => {
  const N = 12, row = Math.floor(v * N);
  const x = (u * N + (row % 2) * 0.5) % 1 - 0.5, y = (v * N) % 1 - 0.5;
  return Math.max(0, 1 - (Math.abs(x * 1.9) ** 2.6 + Math.abs(y * 1.9) ** 2.6)) ** 0.5;
};
await save(normals(512, (u, v) => 9 * knot(u, v)), "bed-waffle-nor");
await save(grey(512, (u, v) => 0.66 + 0.32 * knot(u, v)), "bed-waffle-diff");
await save(grey(128, () => 1), "bed-waffle-rough");

// the rug: cream wool, darker down in the grooves. The fans are bedroom.py's.
{
  const X0 = -1.87, X1 = 0.33, Z0 = -2.62, Z1 = 0.12, w = 1024, h = 1275, px = Buffer.alloc(w * h * 3);
  let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const fan = (d, r0, step, n) => (d <= r0 || d >= r0 + step * n ? 0.8 : (0.5 - 0.5 * Math.cos(((d - r0) / step) * T)) ** 0.7);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = X0 + ((X1 - X0) * i) / w, z = Z0 + ((Z1 - Z0) * j) / h;
    const da = Math.hypot(x + 0.15, z - 0.35), db = Math.hypot(x + 2.3, z + 2.9);
    const k = (da < 1.6 ? fan(da, 0.34, 0.105, 12) : fan(db, 0.3, 0.115, 20)) * 0.34 + 0.66 + (r() - 0.5) * 0.1;
    [236, 226, 206].forEach((c, q) => (px[(j * w + i) * 3 + q] = Math.min(255, c * k ** (1 + q * 0.12))));
  }
  await save(sharp(px, { raw: { width: w, height: h, channels: 3 } }), "bed-rug", 72);
}

const browser = await chromium.launch();
const page = await browser.newPage();
const draw = (fn) => page.evaluate(fn).then((u) => sharp(Buffer.from(u.split(",")[1], "base64")));

await save(await draw(() => {
  // curtain: charcoal, with pairs of fine lines that cross like stems. Tiles.
  const n = 1024, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d");
  g.fillStyle = "#6a625d"; g.fillRect(0, 0, n, n);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() > .5 ? "20,16,14" : "150,140,130"},.10)`; g.fillRect(r() * n, 0, 1, n); }
  g.strokeStyle = "#e6ded2"; g.lineCap = "round";
  for (let k = 0; k < 4; k++) for (const sign of [1, -1]) for (const off of [-n, 0, n]) {
    g.lineWidth = sign > 0 ? 4.5 : 3; g.beginPath();
    for (let y = -4; y <= n + 4; y += 4) { const x = (k + .5) * 256 + off + sign * (58 * Math.sin(y / n * Math.PI * 4 + k * 1.3) + 14 * Math.sin(y / n * Math.PI * 2 + k)); if (y < 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
  }
  return c.toDataURL("image/png");
}), "bed-curtain", 72);

await save(await draw(() => {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d");
  let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const clip = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  // the travel clock, stopped at 10:52
  clip(0, 0, 256, 256, () => {
    g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 256, 256); g.translate(128, 128);
    g.fillStyle = g.strokeStyle = "#1a1817"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 25px Helvetica, Arial, sans-serif";
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; g.fillText(String(i), Math.sin(a) * 84, -Math.cos(a) * 84); }
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30; g.lineWidth = i % 5 ? 1.5 : 4; g.beginPath(); g.moveTo(Math.sin(a) * 104, -Math.cos(a) * 104); g.lineTo(Math.sin(a) * 112, -Math.cos(a) * 112); g.stroke(); }
    const hand = (a, l, w) => { g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(-Math.sin(a) * 12, Math.cos(a) * 12); g.lineTo(Math.sin(a) * l, -Math.cos(a) * l); g.stroke(); };
    hand((10 + 52 / 60) * Math.PI / 6, 46, 8); hand(52 * Math.PI / 30, 72, 5); g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill();
  });
  // black marble, veined
  clip(256, 0, 256, 256, () => {
    g.fillStyle = "#1b1a1a"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { let x = r() * 256, y = r() * 256, a = r() * 7; g.strokeStyle = `rgba(226,220,208,${.12 + r() * .6})`; g.lineWidth = .5 + r() * 2.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 16; k++) { a += (r() - .5) * 1.5; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); } g.stroke(); }
  });
  // the bee, unrolled: across is round its long axis, down is tail to face
  clip(512, 0, 512, 512, () => {
    g.fillStyle = "#efcf55"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#efe3bd"; g.fillRect(0, 60, 512, 190);
    g.fillStyle = "#1d1a18";
    for (let k = 0; k < 5; k++) { const y0 = 66 + k * 37; g.beginPath(); for (let x = 0; x <= 512; x += 8) g.lineTo(x, y0 + 7 * Math.sin(x / 512 * Math.PI * 6 + k * 1.7)); for (let x = 512; x >= 0; x -= 8) g.lineTo(x, y0 + 19 + 7 * Math.sin(x / 512 * Math.PI * 6 + k * 1.7 + .7) + 4 * Math.sin(x / 512 * Math.PI * 10)); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > .5 ? "255,250,220" : "90,60,10"},.07)`; g.fillRect(r() * 512, r() * 512, 3, 3); }
    // eyes and a small smile, on the upper side
    g.fillStyle = "#1d1a18"; for (const x of [80, 176]) { g.beginPath(); g.ellipse(x, 400, 13, 9, 0, 0, 7); g.fill(); }
    g.strokeStyle = "#1d1a18"; g.lineWidth = 4; g.beginPath(); g.arc(128, 404, 14, .3, Math.PI - .3); g.stroke();
  });
  // a snake plant's leaf, tip at the top
  clip(0, 256, 128, 512, () => {
    g.fillStyle = "#c8bd52"; g.fillRect(0, 0, 128, 512);
    g.fillStyle = "#3f5a34"; g.fillRect(17, 0, 94, 512);
    for (let y = -10; y < 520; y += 9) { g.strokeStyle = `rgba(${r() > .45 ? "20,38,22" : "128,150,98"},${.3 + r() * .5})`; g.lineWidth = 2 + r() * 5; g.beginPath(); let yy = y; for (let x = 17; x <= 111; x += 8) { yy += (r() - .5) * 9; g.lineTo(x, yy); } g.stroke(); }
    g.strokeStyle = "#d9cf6c"; g.lineWidth = 3; for (const x of [17, 111]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  });
  // plain patches, 64 px each
  ["#e3cf8a", "#2d4f9c", "#4c8f9c", "#dfe6df", "#d59a45", "#6b3a22", "#f2ede2", "#15120f", "#3a2c1f", "#8f8a86"].forEach((col, i) => { g.fillStyle = col; g.fillRect(128 + (i % 6) * 64, 256 + Math.floor(i / 6) * 64, 64, 64); });
  return c.toDataURL("image/png");
}), "bed-print", 86);
await browser.close();

// green water, cut from the owner's photograph of Punta Cana
const sea = "public/places/punta-cana.webp";
const cuts = [[60, 800, 560], [700, 560, 560], [800, 830, 560]];
for (const [i, [left, top, size]] of cuts.entries())
  await sharp(sea).extract({ left, top, width: size, height: size }).resize(512, 512).modulate({ saturation: 0.72, brightness: 0.86, hue: -10 }).webp({ quality: 80 }).toFile(`public/house/wall/bedroom-${i + 1}.webp`);
