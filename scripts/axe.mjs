#!/usr/bin/env node
// Usage: node scripts/axe.mjs <baseUrl> [path ...]
// Runs axe-core (WCAG 2.0, 2.1 and 2.2, levels A and AA) against each page at
// desktop (1440) and phone (390), in light and dark colour schemes, and exits
// 1 on any violation. The homepage is always checked; pass the other pages.
//
// Pages are scrolled through first so lazily built content exists, and
// animations are stilled (reduced motion) so contrast is read at rest.
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const [base, ...extra] = process.argv.slice(2);
if (!base) {
  console.error("usage: node scripts/axe.mjs <baseUrl> [path ...]");
  process.exit(2);
}
const targets = ["/", ...extra].map((p) => new URL(p, base).href);
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const viewports = [
  { name: "desktop", width: 1440, height: 900, isMobile: false },
  { name: "phone", width: 390, height: 844, isMobile: true },
];

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
let total = 0;

for (const vp of viewports) {
  for (const colorScheme of ["light", "dark"]) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
      colorScheme,
      reducedMotion: "reduce",
    });
    for (const target of targets) {
      const page = await context.newPage();
      await page.goto(target, { waitUntil: "networkidle", timeout: 45000 });
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 60));
        }
        scrollTo({ top: 0, behavior: "instant" });
      });
      await page.waitForTimeout(400);

      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const label = `${vp.name.padEnd(7)} ${colorScheme.padEnd(5)} ${new URL(target).pathname}`;
      if (!violations.length) {
        console.log(`OK   ${label}`);
      } else {
        total += violations.length;
        console.log(`FAIL ${label}`);
        for (const v of violations) {
          console.log(`     ${v.id} (${v.impact}): ${v.help} [${v.nodes.length} node${v.nodes.length > 1 ? "s" : ""}]`);
          for (const n of v.nodes.slice(0, 5)) {
            console.log(`       ${n.target.join(" ")}`);
            const why = (n.any[0] ?? n.all[0] ?? n.none[0])?.message;
            if (why) console.log(`         ${why}`);
          }
        }
      }
      await page.close();
    }
    await context.close();
  }
}

await browser.close();
if (total) {
  console.error(`\naxe: ${total} violation${total > 1 ? "s" : ""}`);
  process.exit(1);
}
console.log("\naxe: no violations");
