// The den's drawn and photographed surfaces.
//   moshe-painting  his name painting and its yellow mount, squared up from a
//                   photograph that stays out of the repo (.house-assets/ref)
//   den-books       covers and blank spines for the turning bookcase
//   den-rug         a plain field with a narrow border
import { existsSync } from "node:fs";
import sharp from "sharp";

const W = 1408;

/** The mount's corners in the photograph: top left, top right, bottom right, bottom left. */
const CORNERS = [[1010.7, 211.2], [1371.2, 130.2], [1371.3, 298.6], [1014.8, 344.6]];
const REF = ".house-assets/ref/13.jpg";

/** The 3x3 that takes the unit square to four points. */
function square([a, b, c, d]) {
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1];
  const x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1];
  const k = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / k, h = (x1 * sy - sx * y1) / k;
  return [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1], g, h];
}

/** Width over height of the real rectangle, for a phone's main lens (24 mm). */
function aspect(m, w, h) {
  const f = w * 24 / 34.6, cx = w / 2, cy = h / 2;
  const len = (x, y, z) => Math.hypot((x - cx * z) / f, (y - cy * z) / f, z);
  return len(m[0], m[3], m[6]) / len(m[1], m[4], m[7]);
}

async function painting() {
  const { data, info } = await sharp(REF).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = square(CORNERS), ratio = aspect(m, info.width, info.height), H = Math.round(W / ratio);
  console.log("painting", W, H, "ratio", ratio.toFixed(3));
  const cubic = (t) => ((t = Math.abs(t)) < 1 ? 1.5 * t ** 3 - 2.5 * t ** 2 + 1 : t < 2 ? -0.5 * t ** 3 + 2.5 * t ** 2 - 4 * t + 2 : 0);
  const out = Buffer.alloc(W * H * 3);
  const S = 0.004; // stay just inside the edge, clear of the wall
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const u = S + ((i + 0.5) / W) * (1 - 2 * S), v = S * 2 + ((j + 0.5) / H) * (1 - 4 * S);
      const z = m[6] * u + m[7] * v + 1;
      const x = (m[0] * u + m[1] * v + m[2]) / z - 0.5, y = (m[3] * u + m[4] * v + m[5]) / z - 0.5;
      const x0 = Math.floor(x), y0 = Math.floor(y);
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let b = -1; b < 3; b++) for (let a = -1; a < 3; a++) s += data[((y0 + b) * info.width + x0 + a) * 3 + c] * cubic(x - x0 - a) * cubic(y - y0 - b);
        out[(j * W + i) * 3 + c] = Math.max(0, Math.min(255, s));
      }
    }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .median(3)
    .sharpen({ sigma: 2.6, m1: 0.2, m2: 2.2 })
    // the photograph is pale and cool: deepen it, then warm the paper to lamplight
    .linear([1.22, 1.2, 1.12], [-62, -64, -62])
    .modulate({ saturation: 1.12 })
    .webp({ quality: 84 })
    .toFile("public/house/wall/moshe-painting.webp");
}

const both = async (svg, name, w, h, q) => {
  const png = await sharp(Buffer.from(svg)).resize(w, h).removeAlpha().png().toBuffer();
  await sharp(png).jpeg({ quality: 95 }).toFile(`.house-assets/tex/${name}.jpg`);
  await sharp(png).webp({ quality: q }).toFile(`public/house/tex/${name}.webp`);
};
let seed = 5;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** 32 invented books, 8 across and 4 down; the last cell is the edge of the pages. */
function books() {
  const cloth = ["#b03a2a", "#ece4d2", "#1f3b57", "#d9b22e", "#24493b", "#e9e0cc", "#2a2624", "#c8642c", "#7fa3b5", "#7a2430", "#efe8da", "#3f5f86", "#cfc22f", "#55613a", "#1d1c22", "#d8cbb0",
    "#8e4a2c", "#e6dcc6", "#2f6a6a", "#c23b30", "#f0eadc", "#4a3a5c", "#b98a3c", "#22324a", "#ddd2bb", "#6b7f58", "#9c2f2a", "#e8dfc9", "#36302b", "#5b87a0", "#c79a3a"];
  const cells = cloth.map((c, i) => {
    const pale = parseInt(c.slice(1, 3), 16) > 200, ink = pale ? ["#5a2f22", "#2c3a4c", "#35503f"][i % 3] : ["#e9d9ae", "#efe7d6"][i % 2];
    const y = [16, 30, 54][i % 3];
    const marks = [
      `<rect x="0" y="${y}" width="64" height="3" fill="${ink}"/><rect x="0" y="${200 - y}" width="64" height="3" fill="${ink}"/>`,
      `<rect x="0" y="34" width="64" height="58" fill="${ink}" opacity=".82"/>`,
      `<rect x="25" y="${y + 14}" width="14" height="96" rx="2" fill="${ink}" opacity=".85"/><circle cx="32" cy="222" r="7" fill="${ink}" opacity=".85"/>`,
      `<rect x="0" y="0" width="64" height="${y + 20}" fill="${ink}" opacity=".7"/>`,
    ][i % 4];
    return `<svg x="${(i % 8) * 64}" y="${(i >> 3) * 256}" width="64" height="256"><rect width="64" height="256" fill="${c}"/>${marks}</svg>`;
  });
  let pages = `<rect width="64" height="256" fill="#e9ddc4"/>`;
  for (let x = 0; x < 64; x += 2) pages += `<rect x="${x}" width="1" height="256" fill="#8d7753" opacity="${(0.15 + r() * 0.4).toFixed(2)}"/>`;
  cells.push(`<svg x="448" y="768" width="64" height="256">${pages}</svg>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="1024">${cells.join("")}</svg>`;
}

function rug() {
  let s = `<rect width="768" height="1024" fill="#c9b48f"/>`;
  for (let y = 0; y < 1024; y += 4) s += `<rect y="${y}" width="768" height="4" fill="${r() > 0.5 ? "#7d5a36" : "#f4e6c8"}" opacity="${(r() * 0.05).toFixed(3)}"/>`;
  const edge = (i, w, c) => `<rect x="${i}" y="${i}" width="${768 - 2 * i}" height="${1024 - 2 * i}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  s = `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".35 .5" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  1.6 0 0 0 -.62"/></filter>${s}`;
  s += edge(17, 34, "#6d3a28") + edge(47, 5, "#46523a") + edge(60, 5, "#6d3a28") + `<rect width="768" height="1024" filter="url(#n)" opacity=".5"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024">${s}</svg>`;
}

await both(books(), "den-books", 512, 1024, 80);
await both(rug(), "den-rug", 768, 1024, 72);
if (existsSync(REF)) await painting();
else console.log("no photograph here; keeping public/house/wall/moshe-painting.webp");
