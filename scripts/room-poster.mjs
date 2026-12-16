// Captures public/house/*.webp, the stills that stand in for the 3D house
// before it loads and where WebGL is unavailable: each room wide and tall, and
// each thing a page is seen from.
// Usage: start the server, then `node scripts/room-poster.mjs [url]`.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3000";
const ROOMS = { living: "/", den: "/#den", bedroom: "/#bedroom", library: "/study" };
const THINGS = {
  tv: "/music", shelf: "/books", chess: "/life", watch: "/life#things",
  desk: "/work", screens: "/projects", gallery: "/places", bed: "/now",
};
// Rooms are wider than most screens, so `object-fit: cover` scales by height
// and the labels, which are placed in frame heights, stay on their things.
const shots = [
  ...Object.entries(ROOMS).flatMap(([n, p]) => [[n, p, 2400, 1000], [`${n}-tall`, p, 1099, 1100]]),
  ...Object.entries(THINGS).map(([n, p]) => [n, p, 1300, 1000]),
];
mkdirSync("public/house", { recursive: true });
const angle = process.env.GPU ?? (process.platform === "darwin" ? "metal" : "swiftshader");
const browser = await chromium.launch({
  args: ["--use-gl=angle", `--use-angle=${angle}`, "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
for (const [name, path, width, height] of shots) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  const url = new URL(path, base);
  url.searchParams.set("poster", "");
  await page.goto(url.href, { waitUntil: "load" });
  await page.waitForSelector('.c-house__stage[data-ready="true"]', { timeout: 60_000 });
  await page.waitForTimeout(2500); // the framed pictures arrive after the first frame
  const data = await page.evaluate(() => document.querySelector(".c-house__stage canvas").toDataURL("image/png"));
  const info = await sharp(Buffer.from(data.split(",")[1], "base64"))
    .resize(name.endsWith("-tall") ? 1100 : width, height, { fit: "fill" })
    .webp({ quality: 78 })
    .toFile(`public/house/${name}.webp`);
  console.log(`public/house/${name}.webp ${info.width}x${info.height} ${(info.size / 1024).toFixed(1)} KB`);
  await page.close();
}
// The share cards: the living room with the name over it, as a visitor sees it, and the shelf.
for (const [path, file] of [["/", "og-image"], ["/study", "og-library"]]) {
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await card.goto(new URL(`${path}?poster`, base).href, { waitUntil: "load" });
  await card.waitForSelector('.c-house__stage[data-ready="true"]', { timeout: 60_000 });
  await card.addStyleTag({ content: ".c-rooms,.c-home__spots,.c-home__hint,.c-library__ways{display:none!important}" });
  await card.waitForTimeout(2500);
  const og = await sharp(await card.screenshot()).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(`public/${file}.jpg`);
  console.log(`public/${file}.jpg ${(og.size / 1024).toFixed(1)} KB`);
}
await browser.close();
