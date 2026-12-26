// Captures public/house/wall/screen-<name>.webp, the front pages of two of his
// products as the den's screens show them: in English, and dark, so that they
// don't glare in the evening. Run it again when one is redesigned,
// then `ONLY=den,desk,screens,work,projects node scripts/room-poster.mjs`.
// Usage: node scripts/den-screens.mjs
import { chromium } from "playwright";
import sharp from "sharp";

const SITES = { gamatria: "https://www.gamatria.app/en", hebrabic: "https://hebrabic.com/" };
const browser = await chromium.launch();
await Promise.all(
  Object.entries(SITES).map(async ([name, url]) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, colorScheme: "dark", reducedMotion: "reduce" });
    const res = await page.goto(url, { waitUntil: "load" });
    if (!res.ok()) throw new Error(`${res.status()} ${url}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(3000);
    const file = `public/house/wall/screen-${name}.webp`;
    const { size } = await sharp(await page.screenshot()).webp({ quality: 82 }).toFile(file);
    console.log(`${file} ${(size / 1024).toFixed(1)} KB`);
  }),
);
await browser.close();
