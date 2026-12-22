import { PHASES, STILL_LIGHT, sunAt } from "./daylight";
import { VIEWS } from "./house";
import { stillHtml, stillScript } from "./still";

/** The script as a browser would run it, at a given moment and URL. */
function run(path: string, now: string, { search = "", hash = "", tall = false } = {}) {
  const links: Record<string, string>[] = [];
  const img = { src: "", previousElementSibling: { srcset: "" } };
  const html = { dataset: {} as Record<string, string> };
  const win: { __still?: () => void } = {};
  const doc = {
    documentElement: html,
    createElement: () => ({}),
    head: { appendChild: (l: Record<string, string>) => links.push(l) },
    querySelector: () => img,
  };
  class Then extends Date {
    static now = () => Date.parse(now);
  }
  new Function("document", "location", "matchMedia", "window", "Date", stillScript(path)!)(doc, { search, hash }, () => ({ matches: tall }), win, Then);
  win.__still!();
  return { phase: html.dataset.phase, arriving: "arriving" in html.dataset, preload: links[0].href, src: img.src, srcset: img.previousElementSibling.srcset };
}

describe("the still", () => {
  it("is of the right hour, and asked for once", () => {
    expect(run("/", "2026-12-21T12:00:00-05:00")).toEqual({ phase: "day", arriving: false, preload: "/house/living-day.webp", src: "/house/living-day.webp", srcset: "/house/living-tall-day.webp" });
    const night = run("/", "2026-12-21T23:00:00-05:00", { hash: "#den", tall: true });
    expect(night).toMatchObject({ phase: "night", arriving: true, preload: "/house/den-tall-night.webp", srcset: "/house/den-tall-night.webp" });
    expect(run("/life", "2026-12-21T17:30:00-05:00", { hash: "#things" }).preload).toBe("/house/watch-dusk.webp");
    expect(run("/", "2026-12-21T17:30:00-05:00", { search: "?time=07:20" }).phase).toBe("dawn");
    expect(run("/", "2026-12-21T17:30:00-05:00", { search: "?poster=day" }).phase).toBe("day");
  });

  it("agrees with the house at every hour", () => {
    for (let h = 0; h < 24; h++) {
      const t = `2026-05-05T${String(h).padStart(2, "0")}:10:00Z`;
      expect(run("/", t).phase).toBe(sunAt(Date.parse(t)).phase);
    }
    expect(Object.keys(STILL_LIGHT)).toEqual([...PHASES]);
  });

  it("knows no pages outside the house", () => {
    expect(stillScript("/404")).toBeNull();
    expect(Object.keys(VIEWS)).toContain("living");
  });

  it("names no picture a scanner could fetch by mistake", () => {
    const html = stillHtml("living", null, 'A "room"', false);
    const open = html.replace(/<noscript>.*<\/noscript>/, "");
    expect(html).toContain("<noscript>");
    expect(open).not.toContain(".webp");
    expect(open).toContain("&quot;room&quot;");
  });
});
