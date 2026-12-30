// Uses everything that opens (lib/opens.ts), by keyboard and by pressing the thing
// itself, at 1440 and 390 px and with reduced motion, and checks that it answers,
// that nothing is drawn once it has stopped, and that it shuts behind you.
// Usage: start the server, then `node scripts/opens-check.mjs [url]`.
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3000";
const HERE = {
  "/#kitchen": [["Open the cupboard", "Close the cupboard"], ["Open the microwave", "Close the microwave"], ["Light the stove", "Turn the stove off"]],
  "/#fridge": [["Close the fridge", "Open the fridge"], ["Open the freezer", "Close the freezer"]],
  "/#stove": [["Open the oven", "Close the oven"], ["Light the stove", "Turn the stove off"]],
  "/": [["Draw the curtains", "Open the curtains"]],
  "/#den": [["Open the window", "Close the window"]],
};
const problems = [];
const browser = await chromium.launch({ args: ["--use-gl=angle", `--use-angle=${process.platform === "darwin" ? "metal" : "swiftshader"}`, "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

async function visit(name, viewport, reducedMotion) {
  const say = (what) => problems.push(`${name}: ${what}`);
  const context = await browser.newContext({ viewport, reducedMotion });
  await context.addInitScript(() => {
    window.__draws = 0;
    const own = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...a) {
      window.__draws++;
      return own.apply(this, a);
    };
  });
  const open = async (path) => {
    const page = await context.newPage();
    page.on("console", (m) => m.type() === "error" && say(`${path}: ${m.text().slice(0, 200)}`));
    page.on("pageerror", (e) => say(`${path}: ${e.message}`));
    const [p, h] = path.split("#");
    await page.goto(`${base}${p}?watch&time=19:00${h ? `#${h}` : ""}`);
    await page.dispatchEvent("body", "pointerdown");
    await page.waitForSelector('.c-house__stage[data-ready="true"]', { timeout: 60_000 });
    await page.waitForTimeout(4500); // the light, the clock, the other floor
    return page;
  };
  const drawn = async (page, ms) => {
    const was = await page.evaluate(() => window.__draws);
    await page.waitForTimeout(ms);
    return (await page.evaluate(() => window.__draws)) - was;
  };
  const button = (page, n) => page.locator(".c-touch", { hasText: n });
  const seen = (page, n) => button(page, n).evaluateAll((l) => l.some((b) => getComputedStyle(b).visibility === "visible"));
  await Promise.all(
    Object.entries(HERE).map(async ([path, things]) => {
      const page = await open(path);
      for (const [shut, opened] of things) {
        if (!(await seen(page, shut))) {
          if (viewport.width > 900) say(`${path}: no button for "${shut}"`);
          continue;
        }
        await button(page, shut).focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1800);
        if (!(await seen(page, opened))) say(`${path}: "${shut}" did nothing`);
        if (!(await button(page, opened).evaluate((b) => b === document.activeElement).catch(() => false))) say(`${path}: "${shut}" lost the focus`);
        if (/stove/i.test(shut)) {
          // a lone frame, such as the minute turning, is not a flame: look twice
          let n = await drawn(page, 400);
          if (n && reducedMotion === "reduce") n = await drawn(page, 400);
          if ((n > 0) !== (reducedMotion !== "reduce")) say(`${path}: the flames ${n ? "move, for someone who asked for less" : "stand still"}`);
          await page.keyboard.press("Space");
          await page.waitForTimeout(700);
        }
      }
      if (path !== "/#den" && path !== "/") {
        // the light moves once a minute; try again rather than call that a loop
        let n = await drawn(page, 900);
        if (n) n = await drawn(page, 900);
        if (n) say(`${path}: still drawing, ${n} calls, with nothing moving`);
      }
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) say(`${path}: wider than the screen`);
      if (path === "/#kitchen") {
        await page.locator(".c-rooms__room", { hasText: "Den" }).click({ force: true });
        await page.waitForTimeout(5500);
        await page.locator(".c-rooms__room", { hasText: "Kitchen" }).click({ force: true });
        await page.waitForTimeout(5500);
        if (await seen(page, "Close the")) say("the kitchen was left open");
      }
      await page.close();
    }),
  );
  if (viewport.width > 900) {
    const page = await open("/#kitchen");
    // the microwave itself, away from its button
    const at = await button(page, "Open the microwave").boundingBox();
    await page.mouse.move(at.x - 20, at.y + 30);
    if ((await page.evaluate(() => document.querySelector(".c-house").style.cursor)) !== "pointer") say("nothing under the pointer on the microwave");
    await page.mouse.click(at.x - 20, at.y + 30);
    await page.waitForTimeout(1200);
    if (!(await seen(page, "Close the microwave"))) say("pressing the microwave itself did nothing");
    await page.close();
    const out = await open("/");
    await out.locator('.c-spot[data-spot="balcony"]').click();
    await out.waitForTimeout(4000);
    if (!out.url().endsWith("#balcony") || (await out.evaluate(() => "walking" in document.documentElement.dataset))) say("never got out on the balcony");
    await out.getByRole("link", { name: "Back inside" }).click();
    await out.waitForTimeout(4000);
    if (await out.evaluate(() => "walking" in document.documentElement.dataset)) say("never came back in");
    await out.close();
  }
  await context.close();
  console.log(`${name}: done`);
}

for (const [name, size, motion] of [["desktop", { width: 1440, height: 900 }, "no-preference"], ["phone", { width: 390, height: 844 }, "no-preference"], ["reduced motion", { width: 1440, height: 900 }, "reduce"]])
  if (!process.env.ONLY || process.env.ONLY === name) await visit(name, size, motion);
await browser.close();
for (const p of new Set(problems)) console.error("FAIL", p);
process.exit(problems.length ? 1 : 0);
