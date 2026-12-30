// Draws the love letter on the kitchen counter and its envelope, seen from above:
// public/house/wall/love-letter.webp and love-envelope.webp. It leads to Two
// Libertines, so Casanova and Don Juan sign it. The words are generated, not a
// quotation. The hand is Snell Roundhand, which comes with macOS: run it there.
// Usage: node scripts/house/art-letter.mjs
import { chromium } from "playwright";
import sharp from "sharp";

const paper = (id, base, seed) => `
  <filter id="${id}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="${base}" numOctaves="4" seed="${seed}"/>
    <feColorMatrix values="0 0 0 0 .42  0 0 0 0 .27  0 0 0 0 .12  0 0 0 .5 -.17"/>
  </filter>`;

const letter = { w: 780, h: 1080 };
const LINES = [
  [150, 84, 72, "My dear,"],
  [270, 84, 49, "I stayed as long as you were"],
  [350, 84, 49, "looking, and left before you"],
  [430, 84, 49, "could. You will wonder why."],
  [545, 84, 49, "My friend has already written"],
  [625, 84, 49, "your name in his book. Do not"],
  [705, 84, 49, "believe him. Nor me."],
  [835, 400, 70, "C. & D. J."],
];
const letterSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${letter.w}" height="${letter.h}">
  <defs>${paper("p", "0.012 0.02", 4)}
    <linearGradient id="fold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6b4a2a" stop-opacity="0"/><stop offset=".48" stop-color="#6b4a2a" stop-opacity=".2"/>
      <stop offset=".52" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="#f0e2c6"/>
  <rect width="100%" height="100%" filter="url(#p)" opacity=".5"/>
  ${[360, 720].map((y) => `<rect y="${y - 22}" width="100%" height="44" fill="url(#fold)"/>`).join("")}
  <g font-family="Snell Roundhand" font-weight="700" fill="#2a1a26">
    ${LINES.map(([y, x, size, t]) => `<text x="${x}" y="${y}" font-size="${size}" transform="rotate(-1.2 ${x} ${y})">${t.replace("&", "&amp;")}</text>`).join("")}
  </g>
  <path d="M430 872 C520 850 640 850 700 866 C640 868 560 876 520 892" fill="none" stroke="#2a1a26" stroke-width="4" stroke-linecap="round"/>
  <rect x="2" y="2" width="${letter.w - 4}" height="${letter.h - 4}" fill="none" stroke="#a88a5e" stroke-opacity=".5" stroke-width="4"/>
</svg>`;

const env = { w: 900, h: 620 };
// a pool of wax: a circle that didn't quite manage to be one
const wax = (r) => {
  const p = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    const k = r * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 2.2) + 0.02 * Math.sin(a * 9));
    return `${(450 + k * Math.cos(a)).toFixed(1)} ${(352 + k * Math.sin(a)).toFixed(1)}`;
  });
  return `M${p.join("L")}Z`;
};
const heart = "M450 402 C396 362 394 312 426 308 C440 307 448 318 450 328 C452 318 460 307 474 308 C506 312 504 362 450 402Z";
const envelopeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${env.w}" height="${env.h}">
  <defs>${paper("p", "0.01 0.016", 9)}
    <filter id="soft" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="9"/></filter>
    <radialGradient id="wax" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#d8303a"/><stop offset=".55" stop-color="#a5141f"/><stop offset="1" stop-color="#6d0912"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="#e6d2ae"/>
  <path d="M0 0L430 330L0 ${env.h}Z" fill="#dfc9a2"/><path d="M${env.w} 0L470 330L${env.w} ${env.h}Z" fill="#dfc9a2"/>
  <path d="M0 ${env.h}L420 300Q450 278 480 300L${env.w} ${env.h}Z" fill="#ead8b7" stroke="#a88a5e" stroke-width="3"/>
  <path d="M0 0L415 366Q450 392 485 366L${env.w} 0Z" fill="#5b3c1c" opacity=".55" filter="url(#soft)" transform="translate(0 9)"/>
  <path d="M0 0L415 356Q450 382 485 356L${env.w} 0Z" fill="#f1e1c3" stroke="#b3966a" stroke-width="3"/>
  <rect width="100%" height="100%" filter="url(#p)" opacity=".45"/>
  <path d="${wax(92)}" fill="#3c1608" opacity=".6" filter="url(#soft)" transform="translate(5 9)"/>
  <path d="${wax(90)}" fill="url(#wax)"/>
  <circle cx="450" cy="352" r="66" fill="#980f1a" stroke="#5e0710" stroke-width="5"/>
  <path d="M390 328A66 66 0 0 1 482 294" fill="none" stroke="#5e0710" stroke-width="7" stroke-linecap="round"/>
  <path d="${heart}" fill="#c9252f" stroke="#5e0710" stroke-width="4"/>
  <path d="M380 318Q396 284 430 272" fill="none" stroke="#ff9d92" stroke-width="7" stroke-linecap="round" opacity=".75"/>
</svg>`;

const browser = await chromium.launch();
for (const [name, { w, h }, svg] of [["love-letter", letter, letterSvg], ["love-envelope", env, envelopeSvg]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<style>*{margin:0}svg{display:block}</style>${svg}`);
  const file = `public/house/wall/${name}.webp`;
  const { size } = await sharp(await page.screenshot()).webp({ quality: 80 }).toFile(file);
  console.log(`${file} ${w}x${h} ${(size / 1024).toFixed(1)} KB`);
}
await browser.close();
