import downloads from "../data/npm-downloads.json";
import {
  LEDGER,
  LEDGER_CHECKED,
  LEDGER_SECTIONS,
  STATUS_LABEL,
  addressOf,
  entriesIn,
  formatDay,
  statusTally,
} from "./ledger";
import { OSS_PACKAGES } from "./portfolio";

describe("ledger entries", () => {
  it("has no duplicate names or URLs", () => {
    expect(new Set(LEDGER.map((e) => e.name)).size).toBe(LEDGER.length);
    expect(new Set(LEDGER.map((e) => e.url)).size).toBe(LEDGER.length);
  });

  it.each(LEDGER.map((e) => [e.name, e] as const))("%s is complete", (_name, e) => {
    expect(e.url).toMatch(/^https:\/\//);
    expect(e.source).toMatch(/^https:\/\//);
    expect(STATUS_LABEL[e.status]).toBeTruthy();
    expect(LEDGER_SECTIONS.some((s) => s.id === e.section)).toBe(true);
    // One plain line, ending in a full stop, short enough to scan.
    expect(e.what).toMatch(/^[A-Z].*\.$/);
    expect(e.what.length).toBeLessThanOrEqual(120);
    if (e.note !== undefined) expect(e.note).toMatch(/^[A-Z].*\.$/);
  });

  it("quotes no prices, revenue or user counts", () => {
    for (const e of LEDGER) {
      const copy = `${e.what} ${e.note ?? ""}`;
      expect(copy).not.toMatch(/[$€£]\s?\d/);
      expect(copy).not.toMatch(/\b(revenue|MRR|ARR)\b/i);
      expect(copy).not.toMatch(/\d[\d,.]*\+?\s*(users|customers|subscribers|sign-?ups)\b/i);
    }
  });

  it("explains every status that is not plain 'live' in its section", () => {
    // A demo or an unfinished project must say what is missing.
    for (const e of LEDGER.filter((x) => x.status === "demo" || x.status === "building")) {
      expect(e.note).toBeTruthy();
    }
  });

  it("marks experiments, and only experiments, as not maintained", () => {
    for (const e of LEDGER) {
      expect(e.status === "unmaintained").toBe(e.section === "experiments");
    }
  });

  it("gives every section at least one entry", () => {
    for (const s of LEDGER_SECTIONS) expect(entriesIn(s.id).length).toBeGreaterThan(0);
  });

  it("was checked on a real past date", () => {
    expect(LEDGER_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Date(LEDGER_CHECKED).getTime()).toBeLessThanOrEqual(Date.now());
  });
});

describe("statusTally", () => {
  it("adds up to the number of entries and drops empty statuses", () => {
    const tally = statusTally();
    expect(tally.reduce((sum, t) => sum + t.count, 0)).toBe(LEDGER.length);
    expect(tally.every((t) => t.count > 0)).toBe(true);
  });

  it("counts a given list", () => {
    expect(statusTally([])).toEqual([]);
    expect(statusTally(LEDGER.filter((e) => e.name === "Retake"))).toEqual([
      { status: "demo", label: "Demo", count: 1 },
    ]);
  });
});

describe("formatting", () => {
  it("addressOf drops www and a trailing slash, keeps the path", () => {
    expect(addressOf("https://www.cognata.app/")).toBe("cognata.app");
    expect(addressOf("https://killergf.com/gallery")).toBe("killergf.com/gallery");
  });

  it("formatDay writes a day in words", () => {
    expect(formatDay("2026-12-13")).toBe("13 December 2026");
    expect(formatDay("2026-01-02")).toBe("2 January 2026");
  });
});

describe("npm downloads data", () => {
  it("has a count for every package on the site, and no others", () => {
    expect(Object.keys(downloads.packages).sort()).toEqual(OSS_PACKAGES.map((p) => p.name).sort());
  });

  it("holds whole, non-negative counts for a real period", () => {
    for (const n of Object.values(downloads.packages)) {
      expect(Number.isInteger(n) && n >= 0).toBe(true);
    }
    expect(downloads.start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(downloads.end > downloads.start).toBe(true);
  });
});
