// Walks the house the way a visitor does, on a desktop and a phone, and watches
// the camera on every frame: it may not go through a wall, spin, jump, stop
// short of the view, or leave the page waiting. Then it changes its mind
// mid-walk a dozen times, and opens rooms straight from their links.
// Usage: start the server, then `node scripts/walk-check.mjs [url]`. Needs a GPU.
// QUICK=1 leaves out half the walks. SLOW=ms is the longest frame allowed (120).
// ASSETS=dir serves /house/ files from there first, to try a bake.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3000";
const SLOW = Number(process.env.SLOW ?? 120);
const SOLID = JSON.parse(readFileSync(new URL("./walk-solid.json", import.meta.url)));
const VIEWS = JSON.parse(execFileSync("node", [new URL("./house/views.mjs", import.meta.url).pathname]));
const ROOMS = { "Front door": "entry", "Living room": "living", Kitchen: "kitchen", Library: "library", Den: "den", Bedroom: "bedroom" };
const LINKS = { den: "/#den", bedroom: "/#bedroom", kitchen: "/#kitchen", watch: "/life#things", desk: "/work" };
/** Half as fast again as a planned walk, for one broken off at speed. */
const MOST = { metres: 8.5, radians: 3.6 };
const angle = process.env.GPU ?? (process.platform === "darwin" ? "metal" : "gl");

/** Every ordered pair of rooms, end to end: a walk that takes each way once. */
function tour(names) {
  const left = new Map(names.map((a) => [a, names.filter((b) => b !== a)]));
  const stack = [names[1]];
  const out = [];
  while (stack.length) {
    const next = left.get(stack.at(-1));
    if (next.length) stack.push(next.pop());
    else out.push(stack.pop());
  }
  return out.reverse();
}

const problems = [];
async function visit(name, viewport, phone) {
  const say = (s) => problems.push(`${name}: ${s}`);
  const browser = await chromium.launch({ args: ["--use-gl=angle", `--use-angle=${angle}`, "--ignore-gpu-blocklist"] });
  const context = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 3 : 1 });
  if (process.env.ASSETS)
    await context.route("**/house/*", (r) => {
      const file = join(process.env.ASSETS, basename(new URL(r.request().url()).pathname));
      return existsSync(file) ? r.fulfill({ path: file }) : r.continue();
    });
  const open = async (path) => {
    const page = await context.newPage();
    page.on("pageerror", (e) => say(`page error: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && !/_vercel/.test(m.location().url) && say(`console: ${m.text()} ${m.location().url}`));
    const url = new URL(path, base);
    url.searchParams.set("watch", "");
    await page.goto(url.href, { waitUntil: "load" });
    await page.evaluate(() => {
      const log = (window.__log = []);
      const look = (t) => {
        const h = window.__house;
        if (h && document.querySelector('.c-house__stage[data-ready="true"]')) {
          const { position: p, lookAt: l } = h.pose();
          log.push([t, ...p, Math.atan2(l[0] - p[0], p[2] - l[2]), "walking" in document.documentElement.dataset]);
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    if (phone) await page.dispatchEvent("body", "pointerdown");
    await page.waitForSelector('.c-house__stage[data-ready="true"]', { timeout: 60_000 });
    return page;
  };
  const arrive = (page) =>
    page.waitForFunction(() => !("walking" in document.documentElement.dataset), null, { timeout: 12_000 }).then(
      () => page.waitForTimeout(120),
      () => say("the page is still waiting for the walk to end"),
    );
  const far = (view, at) => {
    const v = VIEWS[viewport.width < viewport.height ? `${view}-tall` : view] ?? VIEWS[view];
    return Math.hypot(...v.position.map((x, k) => x - at[k + 1]));
  };
  const turned = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  let frames = [];
  const read = async (page, what, view) => {
    const log = await page.evaluate(() => window.__log.splice(0));
    let spin = 0;
    let pace = 0;
    log.forEach((f, i) => {
      const hit = SOLID.find(([, lo, hi]) => [1, 2, 3].every((k) => f[k] > lo[k - 1] && f[k] < hi[k - 1]));
      if (hit) say(`${what}: in the ${hit[0]} at ${f.slice(1, 4).map((v) => v.toFixed(2))}`);
      if (!i) return;
      const was = log[i - 1];
      const dt = Math.max(1 / 125, (f[0] - was[0]) / 1000);
      if (f[5]) frames.push(dt * 1000);
      if (dt > 0.05) return; // a dropped frame says nothing about the walk
      pace = Math.max(pace, Math.hypot(f[1] - was[1], f[2] - was[2], f[3] - was[3]) / dt);
      spin = Math.max(spin, turned(f[4], was[4]) / dt);
    });
    if (pace > MOST.metres) say(`${what}: jumps, ${pace.toFixed(1)} m/s`);
    if (spin > MOST.radians) say(`${what}: spins, ${spin.toFixed(1)} rad/s`);
    if (view && !(far(view, log.at(-1)) < 0.15)) say(`${what}: ends ${far(view, log.at(-1)).toFixed(2)} m from the view`);
    return { spin, pace };
  };

  const page = await open("/");
  await page.waitForTimeout(6000); // the other floor, and the light
  await page.evaluate(() => window.__log.splice(0));
  const press = (room) => page.locator(".c-rooms__room", { hasText: room }).click({ noWaitAfter: true, force: true });
  let ways = tour(Object.keys(ROOMS));
  if (process.env.QUICK) ways = ways.slice(0, 16);
  let worst = { spin: 0, pace: 0 };
  if (ways[0] !== "Living room") throw new Error("the tour starts where the page does");
  for (let i = 1; i < ways.length; i++) {
    await press(ways[i]);
    await page.waitForTimeout(60);
    await arrive(page);
    const got = await read(page, `${ways[i - 1]} to ${ways[i]}`, ROOMS[ways[i]]);
    worst = { spin: Math.max(worst.spin, got.spin), pace: Math.max(worst.pace, got.pace) };
  }
  const calm = frames.toSorted((a, b) => a - b);
  const at = (q) => calm[Math.floor((calm.length - 1) * q)]?.toFixed(0);
  console.log(`${name}: ${ways.length - 1} walks, at most ${worst.pace.toFixed(1)} m/s and ${worst.spin.toFixed(1)} rad/s; frames ${at(0.5)} ms, p95 ${at(0.95)}, p99 ${at(0.99)}, longest ${at(1)}`);
  if (calm.at(-1) > SLOW) say(`a frame took ${at(1)} ms`);

  const minds = ["Den", "Living room", "Bedroom", "Den", "Kitchen", "Bedroom", "Front door", "Library", "Den", "Living room", "Den", "Kitchen", "Living room"];
  for (const [i, room] of minds.entries()) {
    await press(room);
    await page.waitForTimeout(250 + ((i * 397) % 1500));
  }
  await arrive(page);
  await read(page, "changing your mind", "living");
  console.log(`${name}: changed its mind ${minds.length - 1} times`);
  await page.close();

  for (const [view, path] of Object.entries(LINKS)) {
    const p = await open(path);
    const [f] = await p.evaluate(() => window.__log.slice(0, 1));
    if (far(view, f) > 0.15) say(`${path} opens ${far(view, f).toFixed(2)} m from its view`);
    if (await p.evaluate(() => "walking" in document.documentElement.dataset)) say(`${path} opens mid-walk`);
    await p.close();
  }
  console.log(`${name}: ${Object.keys(LINKS).length} links open where they say`);
  await browser.close();
}

const which = process.env.ONLY;
await Promise.all([
  ...(which === "phone" ? [] : [visit("desktop", { width: 1440, height: 900 }, false)]),
  ...(which === "desktop" ? [] : [visit("phone", { width: 390, height: 844 }, true)]),
]);
for (const p of new Set(problems)) console.error("FAIL", p);
process.exit(problems.length ? 1 : 0);
