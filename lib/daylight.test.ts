import { PHASES, STILL_LIGHT, daylight, innerShare, shiftFor, sunAt, type Daylight } from "./daylight";

const at = (iso: string) => daylight(new Date(iso));
const numbers = (d: Daylight) => [d.lampLevel, d.innerLevel, ...d.skyColor, ...PHASES.map((p) => d.city[p])];

describe("daylight", () => {
  // timeanddate.com-style checks: the sun's centre is 0.83 below at the listed minute
  it.each([
    ["winter solstice sunrise", "2026-12-21T07:17:00-05:00"],
    ["winter solstice sunset", "2026-12-21T16:32:00-05:00"],
    ["summer solstice sunrise", "2026-06-21T05:25:00-04:00"],
    ["summer solstice sunset", "2026-06-21T20:31:00-04:00"],
  ])("puts the sun on the horizon at %s", (_, iso) => {
    expect(Math.abs(at(iso).altitude + 0.83)).toBeLessThan(0.6);
  });

  it.each([
    ["2026-12-21T12:00:00-05:00", 25.9],
    ["2026-06-21T13:00:00-04:00", 72.7],
    ["2026-03-20T13:03:00-04:00", 49.2],
  ])("has the right height at noon, %s", (iso, height) => {
    expect(Math.abs(at(iso).altitude - height)).toBeLessThan(0.7);
  });

  it("goes round the day in order", () => {
    for (const [day, zone] of [["2026-12-21", "-05:00"], ["2026-06-21", "-04:00"]]) {
      const seen: string[] = [];
      for (let m = 3 * 60; m < 24 * 60; m += 5) {
        const p = at(`${day}T${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00${zone}`).phase;
        if (seen[seen.length - 1] !== p) seen.push(p);
      }
      expect([day, ...seen]).toEqual([day, "night", "dawn", "day", "dusk", "night"]);
    }
  });

  // the look he asked to keep: lamps at full strength, no sky, the dusk skyline
  it("keeps the winter evening as it was first lit", () => {
    for (const t of ["16:50", "17:30", "18:30", "19:30"]) {
      const d = at(`2026-12-21T${t}:00-05:00`);
      expect([t, d.phase, d.lampLevel, ...d.skyColor, d.city.dusk > 0.95]).toEqual([t, "dusk", 1, 0, 0, 0, true]);
    }
  });

  it("turns the lamps off by day and on by night", () => {
    const noon = at("2026-12-21T12:00:00-05:00");
    expect(noon.lampLevel).toBe(0);
    expect(noon.skyColor[0]).toBeGreaterThan(0.95);
    const late = at("2026-12-21T02:00:00-05:00");
    expect(late.phase).toBe("night");
    expect(late.lampLevel).toBeGreaterThan(0.5);
    const early = at("2026-12-21T06:45:00-05:00").skyColor;
    expect(early[2]).toBeGreaterThan(early[0]); // blue first
    const later = at("2026-12-21T07:35:00-05:00").skyColor;
    expect(later[0]).toBeGreaterThan(later[2]); // then warm
  });

  // the front hall and the kitchen have no window: by day they looked like evening
  it("keeps some lamps on by day where there is little window", () => {
    expect(at("2026-12-21T12:00:00-05:00").innerLevel).toBeGreaterThan(0.4);
    expect(at("2026-06-21T13:00:00-04:00").innerLevel).toBeGreaterThan(0.4);
    for (const t of ["02:00", "18:00", "23:30"]) {
      const d = at(`2026-12-21T${t}:00-05:00`);
      expect([t, d.innerLevel]).toEqual([t, d.lampLevel]);
    }
    expect([innerShare(-3), innerShare(1), innerShare(4.4), innerShare(7.5)]).toEqual([0, 0, 1, 1]);
  });

  it("turns the lamps down late, with a little blue from the city", () => {
    const evening = at("2026-12-21T19:00:00-05:00");
    const late = at("2026-12-21T23:00:00-05:00");
    expect(late.lampLevel).toBeLessThan(evening.lampLevel);
    expect(late.skyColor[2]).toBeGreaterThan(late.skyColor[0]);
    expect(late).toMatchObject({ lampLevel: STILL_LIGHT.night.lampLevel, skyColor: STILL_LIGHT.night.skyColor });
  });

  it("never jumps, clock changes and midnights included", () => {
    const stretches = ["2026-03-08", "2026-11-01", "2026-06-21", "2026-12-21", "2026-12-31"].map((d) => Date.parse(`${d}T00:00:00Z`));
    for (const start of stretches) {
      let was = numbers(daylight(new Date(start)));
      for (let m = 1; m <= 2 * 24 * 60; m++) {
        const is = numbers(daylight(new Date(start + m * 60000)));
        const jump = Math.max(...is.map((v, i) => Math.abs(v - was[i])));
        if (jump > 0.04) throw new Error(`${new Date(start + m * 60000).toISOString()} jumps ${jump}`);
        was = is;
      }
    }
  });

  it("always shows one whole city", () => {
    for (let h = 0; h < 24 * 370; h += 1.7) {
      const { city } = daylight(new Date(Date.UTC(2026, 0, 1) + h * 3600000));
      for (const p of PHASES) expect(city[p]).toBeGreaterThanOrEqual(0);
      expect(PHASES.reduce((s, p) => s + city[p], 0)).toBeCloseTo(1, 6);
    }
  });

  it("takes each still in its own phase", () => {
    for (const p of PHASES) {
      expect(STILL_LIGHT[p].phase).toBe(p);
      expect(STILL_LIGHT[p].city[p]).toBeGreaterThan(0.9);
    }
  });

  it("moves the clock for ?time", () => {
    for (const now of [Date.parse("2026-12-21T17:00:00-05:00"), Date.parse("2026-07-04T23:30:00-04:00")]) {
      expect(shiftFor("", now)).toBe(0);
      const noon = now + shiftFor("?poster&time=12:00", now);
      expect(new Date(noon).toLocaleTimeString("en-GB", { timeZone: "America/New_York" })).toBe("12:00:00");
      expect(sunAt(noon).phase).toBe("day");
    }
  });
});
