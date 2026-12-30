// Captures public/house/<view>[-tall]-<phase>.webp, the stills that stand in for
// the 3D house before it loads and where WebGL is unavailable: every view, wide
// and as a phone sees it, at dawn, by day, at dusk and by night. Also writes the
// share cards, which are of the evening.
// Usage: start the server, then `node scripts/room-poster.mjs [url]`.
// ONLY=kitchen,pot,contact does just those stills and share cards; PHASES=day,night
// just those hours. ASSETS=dir takes the house from there, to try a bake, and
// OUT=dir puts the stills there instead.
import { existsSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3000";
const ROOMS = { entry: "/#entry", living: "/", kitchen: "/#kitchen", den: "/#den", bedroom: "/#bedroom", library: "/study", balcony: "/#balcony", fridge: "/#fridge", stove: "/#stove" };
const THINGS = {
  tv: "/music", shelf: "/books", chess: "/life", watch: "/life#things",
  desk: "/work", screens: "/projects", gallery: "/places", bed: "/now", stand: "/life#wardrobe",
  pot: "/life#home", door: "/contact",
};
// Rooms are wider than most screens, so `object-fit: cover` scales by height
// and the labels, which are placed in frame heights, stay on their things.
const shots = [
  ...Object.entries(ROOMS).flatMap(([n, p]) => [[n, p, 2400, 1000], [`${n}-tall`, p, 1099, 1100]]),
  ...Object.entries(THINGS).flatMap(([n, p]) => [[n, p, n === "pot" ? 2400 : 1300, 1000], [`${n}-tall`, p, 799, 1000]]),
];
// the pot is also stood at with no page beside it, so it is taken whole
const only = process.env.ONLY?.split(",");
const wanted = (name) => !only || only.includes(name);
const phases = process.env.PHASES?.split(",") ?? ["dawn", "day", "dusk", "night"];
const out = process.env.OUT ?? "public/house";
mkdirSync(out, { recursive: true });
const angle = process.env.GPU ?? (process.platform === "darwin" ? "metal" : "swiftshader");
const browser = await chromium.launch({
  args: ["--use-gl=angle", `--use-angle=${angle}`, "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const context = await browser.newContext({ deviceScaleFactor: 2 });
if (process.env.ASSETS)
  await context.route("**/house/*", (r) => {
    const file = join(process.env.ASSETS, basename(new URL(r.request().url()).pathname));
    return existsSync(file) ? r.fulfill({ path: file }) : r.continue();
  });
const size = { width: 1200, height: 630 };
const newPage = async (viewport) => {
  const page = await context.newPage();
  await page.setViewportSize(viewport);
  return page;
};
const poster = (path) => {
  const url = new URL(path, base);
  url.searchParams.set("poster", "dusk");
  return url.href;
};
const take = async ([name, path, width, height]) => {
  const page = await newPage({ width, height });
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.goto(poster(path), { waitUntil: "load" });
  await page.waitForSelector('.c-house__stage[data-ready="true"]', { timeout: 120_000 });
  for (const phase of phases) {
    const data = await page.evaluate(async (p) => {
      await window.__house.light(p);
      return document.querySelector(".c-house__stage canvas").toDataURL("image/png");
    }, phase);
    const file = `${out}/${name}-${phase}.webp`;
    const info = await sharp(Buffer.from(data.split(",")[1], "base64"))
      .resize(name.endsWith("-tall") ? Math.round(width / 100) * 100 : width, height, { fit: "fill" })
      .webp({ quality: 78 })
      .toFile(file);
    console.log(`${file} ${info.width}x${info.height} ${(info.size / 1024).toFixed(1)} KB`);
  }
  await page.close();
};
const left = shots.filter(([name]) => wanted(name.replace(/-tall$/, "")));
await Promise.all([1, 2, 3].map(async () => {
  while (left.length) await take(left.shift());
}));
// The share cards: the living room with the name over it, as a visitor sees it, and the shelf.
for (const [path, file] of [["/", "og-image"], ["/study", "og-library"]]) {
  if (process.env.OUT || !wanted(file)) continue;
  const card = await newPage(size);
  await card.goto(poster(path), { waitUntil: "load" });
  await card.waitForSelector('.c-house__stage[data-ready="true"]', { timeout: 60_000 });
  await card.addStyleTag({ content: ".c-rooms,.c-home__spots,.c-home__hint,.c-library__ways{display:none!important}" });
  await card.waitForTimeout(2500);
  const og = await sharp(await card.screenshot()).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(`public/${file}.jpg`);
  console.log(`public/${file}.jpg ${(og.size / 1024).toFixed(1)} KB`);
}
// Every other page: its thing on the left, its title and first line on the right.
mkdirSync("public/og", { recursive: true });
for (const [thing, path] of Object.entries(THINGS).filter(([, p]) => !p.includes("#"))) {
  if (process.env.OUT || !wanted(path.slice(1))) continue;
  const card = await newPage(size);
  await card.goto(poster(path), { waitUntil: "load" });
  await card.waitForSelector('.c-house__stage[data-ready="true"]', { timeout: 60_000 });
  await card.addStyleTag({
    content: `.c-rooms, .c-page > :not(.c-nowpage__head) { display: none !important }
      .c-page { display: flex !important; align-items: center; min-height: 100vh !important; padding-block: 0 !important }
      .c-nowpage__head { margin: 0 !important; padding: 0 !important; border: 0 !important }
      .c-nowpage__h1 { font-size: 76px !important }
      .c-nowpage__lede { font-size: 25px !important; line-height: 1.45 !important }
      .c-nowpage__head > :not(h1, .c-nowpage__lede) { display: none !important }
      ::-webkit-scrollbar { display: none }`,
  });
  await card.evaluate(async (src) => {
    const lede = document.querySelector(".c-nowpage__lede");
    // A card can't be clicked: where the line goes on to a link or the small print, its first sentence does.
    if (lede.querySelector("a") || lede.textContent.length > 140) lede.textContent = lede.textContent.match(/^.*?\.(?=\s)/)[0];
    const still = new Image();
    still.src = src;
    await still.decode();
    const { left } = document.querySelector(".c-page").getBoundingClientRect();
    still.style.cssText = `position:fixed;inset:0 auto auto 0;width:${left}px;height:100vh;object-fit:cover;z-index:99`;
    document.body.append(still);
  }, `/house/${thing}-dusk.webp`);
  const og = await sharp(await card.screenshot()).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(`public/og${path}.jpg`);
  console.log(`public/og${path}.jpg ${(og.size / 1024).toFixed(1)} KB`);
  await card.close();
}
await browser.close();
