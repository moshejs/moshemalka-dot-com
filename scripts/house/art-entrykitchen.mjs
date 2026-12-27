// Draws the surfaces of the front hall and the kitchen, for Blender
// (.house-assets/tex) and the site (public/house/tex). All generated, except the
// Kandinsky on the ledge: "Composition 8", 1923, in the public domain, squared up
// from a photograph of the print.
import { existsSync } from "node:fs";
import sharp from "sharp";

let s = 11;
const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const mix = (a, b, t) => a + (b - a) * t;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Soft noise that repeats, `fx` by `fy` cells to the tile. */
const noise = (fx, fy) => {
  const g = Float32Array.from({ length: fx * fy }, r);
  return (u, v) => {
    const x = (((u % 1) + 1) % 1) * fx, y = (((v % 1) + 1) % 1) * fy;
    const i = Math.floor(x), j = Math.floor(y);
    const sm = (t) => t * t * (3 - 2 * t);
    const at = (a, b) => g[(b % fy) * fx + (a % fx)];
    return mix(mix(at(i, j), at(i + 1, j), sm(x - i)), mix(at(i, j + 1), at(i + 1, j + 1), sm(x - i)), sm(y - j)) - 0.5;
  };
};
const cloud = (f, n, k = 0.5) => {
  const o = Array.from({ length: n }, (_, i) => [noise(f << i, f << i), k ** i]);
  return (u, v) => o.reduce((a, [q, w]) => a + q(u, v) * w, 0);
};
const save = async (name, w, h, at, quality = 78) => {
  const b = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = at(x / w, y / h, x, y);
      for (let k = 0; k < 3; k++) b[(y * w + x) * 3 + k] = Math.max(0, Math.min(255, Math.round(c[k])));
    }
  const img = () => sharp(b, { raw: { width: w, height: h, channels: 3 } });
  await img().jpeg({ quality: 96, chromaSubsampling: "4:4:4" }).toFile(`.house-assets/tex/${name}.jpg`);
  await img().webp(quality === 100 ? { lossless: true } : { quality }).toFile(`public/house/tex/${name}.webp`);
};
/** The relief of a tiling height, in texels, as a normal map (green up, like the scans). */
const relief = (name, n, h) => save(`${name}-nor`, n, n, (u, v) => {
  const e = 1 / n, d = [(h(u - e, v) - h(u + e, v)) / 2, (h(u, v + e) - h(u, v - e)) / 2, 1], l = Math.hypot(...d);
  return d.map((c) => (c / l / 2 + 0.5) * 255);
}, 90);
const tint = (a, b, t) => a.map((v, k) => mix(v, b[k], Math.max(0, Math.min(1, t))));

// cupboards: pale veneer, fine straight grain up the door
{
  const a = noise(200, 3), b = noise(90, 2), c = noise(9, 1), d = noise(256, 12);
  await save("kitchen-wood", 512, 512, (u, v) => {
    const t = 0.5 + a(u, v) * 0.7 + b(u, v) * 0.4 + c(u, v) * 0.25 + d(u, v) * 0.6;
    return tint(hex("#d0b592"), hex("#ebd8bd"), t);
  }, 72);
  // the same grain as combed ridges you could feel, the dark lines lowest
  await relief("kitchen-wood", 512, (u, v) => a(u, v) * 0.75 + b(u, v) * 0.8 + d(u, v) * 0.3);
  await save("kitchen-wood-rough", 512, 512, (u, v) => Array(3).fill(215 - (a(u, v) + d(u, v)) * 60), 72);
}
// counter: black granite, flecked with bronze and grey
{
  const n = 512, px = new Float32Array(n * n * 3), cl = cloud(6, 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = 13 + cl(x / n, y / n) * 9; px.set([k, k, k * 0.98], (y * n + x) * 3); }
  const kinds = ["#6b5233", "#4c4a45", "#8d7a58", "#2f3431", "#a79f8f"].map(hex);
  for (let i = 0; i < 2100; i++) {
    const cx = r() * n, cy = r() * n, big = r() ** 5, R = 0.7 + big * 4.5, c = kinds[Math.floor(r() * r() * 5)], al = 0.18 + r() * 0.5, turn = r() * 3.14, sq = 0.4 + r() * 0.6;
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
      const p = x * Math.cos(turn) + y * Math.sin(turn), q = (y * Math.cos(turn) - x * Math.sin(turn)) / sq;
      const e = Math.max(0, Math.min(1, R + 0.5 - Math.hypot(p, q) - (r() - 0.5) * R * 0.5)) * al;
      const o = (((Math.floor(cy) + y + n) % n) * n + ((Math.floor(cx) + x + n) % n)) * 3;
      for (let k = 0; k < 3; k++) px[o + k] = mix(px[o + k], c[k], e);
    }
  }
  await save("kitchen-granite", n, n, (_, __, x, y) => px.subarray((y * n + x) * 3, (y * n + x) * 3 + 3));
}
// splashback: split stone, sand to rose to grey
{
  const a = cloud(4, 3), b = cloud(5, 3), f = noise(24, 170), g = cloud(48, 2);
  await save("kitchen-stone", 512, 512, (u, v) => {
    let c = tint(hex("#cdb9a2"), hex("#eee2d0"), 0.55 + a(u, v) * 1.5);
    c = tint(c, hex("#d8b19c"), b(u, v) * 1.4);
    c = tint(c, hex("#b9b2a6"), -b(v, u) * 1.3);
    return c.map((x) => x * (1 + f(u, v) * 0.18 + g(u, v) * 0.16));
  }, 72);
}
// kitchen floor: big clay tiles, two by two
{
  const a = cloud(5, 5, 0.6), b = noise(3, 3), tone = [0.5, 0.72, 0.62, 0.38];
  await save("kitchen-tile", 512, 512, (u, v, x, y) => {
    const e = Math.min(x % 256, 255 - (x % 256), y % 256, 255 - (y % 256));
    const c = tint(hex("#5c4034"), hex("#8f6b58"), tone[(x >> 8) + (y >> 8) * 2] + a(u, v) * 0.75 + b(u, v) * 0.2);
    return tint(hex("#6e5d4f"), c, (e - 1.5) / 2);
  });
}
// tray: black marble, white veins
{
  const w = 512, h = 512, px = new Float32Array(w * h), cl = cloud(4, 4);
  for (let i = 0; i < 30; i++) {
    let x = r() * w, y = r() * h, a = r() * 6.3, th = 0.3 + r() ** 4 * 1.5;
    for (let k = 0; k < 520; k++) {
      a += (r() - 0.5) * 0.5; x += Math.cos(a) * 0.8; y += Math.sin(a) * 0.8; th = Math.max(0.3, th + (r() - 0.5) * 0.15);
      for (let q = -3; q <= 3; q++) for (let p = -3; p <= 3; p++) {
        const o = ((Math.floor(y) + q + h * 8) % h) * w + ((Math.floor(x) + p + w * 8) % w);
        px[o] = Math.max(px[o], Math.min(1, Math.max(0, th + 0.4 - Math.hypot(p, q))) * Math.min(1, th));
      }
    }
  }
  await save("entry-marble", w, h, (u, v, x, y) => tint([17, 19, 18].map((k) => k + cl(u, v) * 16), hex("#cfc8bd"), px[y * w + x] * (0.75 + cl(v, u))));
}
// flat paints, sixteen pixels each; SWATCH in entrykitchen.py has the same order
{
  const P = ["#c4101c", "#f4f1ea", "#c98a12", "#e8780f", "#d3a47c", "#8f9487", "#23356f", "#6d6f6c", "#f0ebe1", "#17110e", "#b9bdb9", "#3a1d12", "#9b6a3c", "#e2dccf", "#3f5f3a", "#e6bd62"].map(hex);
  await save("entry-paint", 64, 64, (_, __, x, y) => P[(x >> 4) + (y >> 4) * 4], 100);
}

const ref = ".house-assets/ref/5.jpg";
if (existsSync(ref)) {
  // corners of the printed area, and of nothing else
  const from = [[562, 219.5], [1106.5, 314.5], [1156, 635], [556, 560.5]], W = 880, H = 616;
  const to = [[0, 0], [W, 0], [W, H], [0, H]];
  const M = to.flatMap(([x, y], i) => [[x, y, 1, 0, 0, 0, -x * from[i][0], -y * from[i][0], from[i][0]], [0, 0, 0, x, y, 1, -x * from[i][1], -y * from[i][1], from[i][1]]]);
  for (let i = 0; i < 8; i++) {
    const p = M.slice(i).reduce((b, _, k) => (Math.abs(M[i + k][i]) > Math.abs(M[b][i]) ? i + k : b), i);
    [M[i], M[p]] = [M[p], M[i]];
    for (let j = 0; j < 8; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k < 9; k++) M[j][k] -= f * M[i][k]; }
  }
  const h = M.map((row, i) => row[8] / row[i]);
  const { data, info } = await sharp(ref).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y, k) => data[(y * info.width + x) * 3 + k];
  // the white mount round the print says what colour the lamp was, side to side
  const white = (x, y) => [0, 1, 2].map((k) => { let t = 0; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) t += px(x + i, y + j, k); return t / 121; });
  const [tl, tr, br, bl] = [[522, 200], [1130, 285], [1190, 660], [512, 590]].map(([x, y]) => white(x, y));
  const out = Buffer.alloc(W * H * 3);
  const cub = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const w = h[6] * x + h[7] * y + 1, u = (h[0] * x + h[1] * y + h[2]) / w, v = (h[3] * x + h[4] * y + h[5]) / w;
    const i = Math.floor(u), j = Math.floor(v);
    for (let k = 0; k < 3; k++) {
      const row = (q) => cub(px(i - 1, q, k), px(i, q, k), px(i + 1, q, k), px(i + 2, q, k), u - i);
      const lit = mix(mix(tl[k], tr[k], x / W), mix(bl[k], br[k], x / W), y / H);
      out[(y * W + x) * 3 + k] = Math.max(0, Math.min(255, (cub(row(j - 1), row(j), row(j + 1), row(j + 2), v - j) * 246) / lit));
    }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).sharpen({ sigma: 1.1 }).webp({ quality: 84 }).toFile("public/house/wall/kandinsky.webp");
}
