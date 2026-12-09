// Writes the per-page share cards (1200×630 JPEG) for the two pages that have
// their own look:
//   public/name/og.jpg   "The Name Moshe": its hero (letters in the water,
//                        their values, the title)
//   public/og-study.jpg  The Study: the lamplit room
//
// Each is a screenshot of the real page, so the card always matches it.
// Run against a production build, after changing either page:
//   yarn build && yarn start -p 3000
//   node scripts/page-og.mjs [baseUrl] [name|study]
//
// The Study needs WebGL; like scripts/study-shot.mjs this uses the Mac's GPU
// by default (GPU=swiftshader elsewhere).
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const only = process.argv[3];
const out = (rel) => fileURLToPath(new URL(`../public/${rel}`, import.meta.url));
const angle = process.env.GPU ?? (process.platform === "darwin" ? "metal" : "swiftshader");

const browser = await chromium.launch({
  args: ["--use-gl=angle", `--use-angle=${angle}`, "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const context = await browser.newContext({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
  colorScheme: "light",
  reducedMotion: "reduce",
});

async function shoot(page, file) {
  await page.screenshot({ path: out(file), type: "jpeg", quality: 86 });
  const kb = statSync(out(file)).size / 1024;
  console.log(`page-og: wrote public/${file} (${kb.toFixed(0)} KB)`);
  if (kb > 300) {
    console.error(`page-og: public/${file} is over 300 KB; lower the quality`);
    process.exitCode = 1;
  }
}

if (!only || only === "name") {
  const page = await context.newPage();
  await page.goto(`${base}/name/index.html`, { waitUntil: "networkidle" });
  // The card is the hero alone: the letters, their values and the title.
  // The standfirst, the chapter list and the chapter rail are page furniture.
  await page.addStyleTag({
    content: `
      .hero-dek, .hero-toc, .rail, [data-rail] { display: none !important; }
      .hero {
        box-sizing: border-box; min-height: 630px; padding-block: 0 !important;
        display: flex; flex-direction: column; justify-content: center;
        --ch: 190px !important; --band: 112px !important;
      }
      /* In the flex column the word block would shrink to the letters; keep
         the water running edge to edge. */
      .hero-word { width: 100%; margin-inline: 0 !important; }
      .hero-sum { margin-bottom: 22px !important; }
      /* Says what the card is, in the page's own label style. */
      .hero-text::after {
        content: "The Name Moshe  ·  name.moshemalka.com";
        display: block; margin-top: 26px;
        font-family: var(--f-mono); font-size: 17px; letter-spacing: .08em; color: var(--muted);
      }
      html { overflow: hidden; }
    `,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await shoot(page, "name/og.jpg");
  await page.close();
}

if (!only || only === "study") {
  const page = await context.newPage();
  await page.goto(`${base}/study`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !!(window.__studyProbe || window.__studyState), { timeout: 60000 });
  await page.waitForTimeout(7000); // fonts → spines, arrival dolly, shadow/AO settle
  // Keep the title; drop the Home link, the count and the instructions.
  await page.addStyleTag({
    content: `.study header > a, .study header > p, .study footer { visibility: hidden !important; }`,
  });
  await page.waitForTimeout(300);
  await shoot(page, "og-study.jpg");
  await page.close();
}

await browser.close();
