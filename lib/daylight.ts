/**
 * The light outside, by the clock on his wall: New York time for every visitor,
 * worked out from where the sun is over the city (40.7, -74.0). Everything the
 * house needs to blend its two baked layers, "lamps" and "sky"; the contract is
 * in docs/HOUSE-PLAN.md. Pure and framework-free.
 */
export type Phase = "dawn" | "day" | "dusk" | "night";
export const PHASES: readonly Phase[] = ["dawn", "day", "dusk", "night"];

/** Linear RGB, 1 being the white daylight the "sky" layer was baked with; eyes
    used to the daylight see a room by it brighter than that. */
export type Rgb = readonly [number, number, number];

export type Daylight = {
  /** Degrees of the sun above the horizon; negative once it has set. */
  altitude: number;
  /** For choosing a still. Everything else moves smoothly; this steps. */
  phase: Phase;
  /** Times the "lamps" layer: 1 in the evening, lower late at night, 0 at noon. */
  lampLevel: number;
  /** The same for the rooms daylight hardly reaches (`innerShare`), where some
      lamps stay on all day. Never less than lampLevel. */
  innerLevel: number;
  /** Times the "sky" layer. */
  skyColor: Rgb;
  /** How much of each picture of the city is in the window; they add up to 1. */
  city: Record<Phase, number>;
};

type Sun = { altitude: number; morning: boolean; late: number; phase: Phase };

/**
 * Where the sun is, and how far the evening has turned into night. A winter sun
 * is long gone by six, but an evening isn't over: dusk stays in the window until
 * about nine by the sun's clock (or well after a summer sunset), which `late`
 * then takes from 0 to 1.
 *
 * Self-contained on purpose: its source is also the inline script that picks the
 * still before the page paints (lib/still.ts), so it may not call anything else
 * in this file. It reckons in solar time, so clock changes don't reach it.
 */
export function sunAt(ms: number): Sun {
  const rad = Math.PI / 180;
  const days = (ms - 946728000000) / 86400000;
  const g = (357.528 + 0.9856003 * days) * rad;
  const lon = (280.46 + 0.9856474 * days + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const tilt = 23.439 * rad;
  const dec = Math.asin(Math.sin(tilt) * Math.sin(lon));
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon));
  const turn = (18.697374558 + 24.06570982441908 * days) * 15 - 74 - ra / rad;
  // hours since the sun was due south, 0 to 24
  const past = ((((turn % 360) + 360) % 360) / 15);
  const lat = 40.7 * rad;
  const altitude = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(past * 15 * rad)) / rad;
  const morning = past >= 12;
  const sunset = Math.acos(-Math.tan(lat) * Math.tan(dec)) / rad / 15;
  const x = Math.min(1, Math.max(0, (past - Math.max(8.8, sunset + 1.3)) / 1.2 + 0.5));
  const late = morning ? 1 : x * x * (3 - 2 * x);
  const phase = morning ? (altitude < -9 ? "night" : altitude < 10 ? "dawn" : "day") : altitude > 8 ? "day" : late < 0.5 ? "dusk" : "night";
  return { altitude, morning, late, phase };
}

/** Sun's altitude, lamps, sky. The evening ends at -3 in lamplight alone, which
    is how the rooms were first lit. */
type Key = readonly [number, number, Rgb];
/** Late on, the lamps are turned down and the lit city comes in, faint and blue. */
const NIGHT: Key = [-16, 0.62, [0.07, 0.11, 0.24]];
const MORNING: Key[] = [
  NIGHT,
  [-10, 0.5, [0.06, 0.09, 0.2]],
  [-4, 0.3, [0.22, 0.27, 0.48]],
  [0, 0.22, [0.78, 0.55, 0.52]],
  [5, 0.1, [1.65, 1.15, 0.85]],
  [12, 0, [2.1, 1.85, 1.6]],
  [24, 0, [2.3, 2.2, 2.08]],
];
const EVENING: Key[] = [
  [-3, 1, [0, 0, 0]],
  [2, 0.92, [0.5, 0.25, 0.14]],
  [7, 0.5, [1.5, 0.96, 0.58]],
  [14, 0.1, [2.2, 1.85, 1.4]],
  [24, 0, [2.3, 2.2, 2.08]],
];

/** How far the lamps stay up by day in the front hall, the kitchen and the den. */
const INNER = 0.75;
/** The front of the house, on both floors, by z: none of it to all of it. */
export const INNER_FROM = 2.2;
export const INNER_TO = 3.4;
/** How much a place at this z is one of those rooms, 0 to 1. The shader in
    components/home/baked.ts does the same. */
export const innerShare = (z: number) => step(INNER_FROM, INNER_TO, z);

function between(keys: Key[], altitude: number) {
  const i = keys.findIndex(([a]) => a > altitude);
  if (i === 0) return keys[0];
  if (i < 0) return keys[keys.length - 1];
  const [a, b] = [keys[i - 1], keys[i]];
  const t = (altitude - a[0]) / (b[0] - a[0]);
  const mix = (p: number, q: number) => p + (q - p) * t;
  return [altitude, mix(a[1], b[1]), [0, 1, 2].map((k) => mix(a[2][k], b[2][k])) as unknown as Rgb] as const;
}
const step = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

function light({ altitude, morning, late, phase }: Sun): Daylight {
  const [, lamps, sky] = between(morning ? MORNING : EVENING, altitude);
  const turnIn = (from: number, to: number) => (morning ? from : from + (to - from) * late);
  const lampLevel = turnIn(lamps, NIGHT[1]);
  const skyColor = sky.map((v, k) => turnIn(v, NIGHT[2][k])) as unknown as Rgb;
  const day = morning ? step(0, 11, altitude) : step(2, 14, altitude);
  const dawn = morning ? step(-14, -5, altitude) * (1 - day) : 0;
  const night = morning ? 1 - day - dawn : late * (1 - day);
  const innerLevel = Math.max(lampLevel, INNER * step(-6, 8, altitude));
  return { altitude, phase, lampLevel, innerLevel, skyColor, city: { dawn, day, night, dusk: Math.max(0, 1 - day - dawn - night) } };
}

export const daylight = (date: Date): Daylight => light(sunAt(date.getTime()));

/** The light each still is taken in, whatever the season. */
export const STILL_LIGHT: Record<Phase, Daylight> = {
  dawn: light({ altitude: 1.5, morning: true, late: 1, phase: "dawn" }),
  day: light({ altitude: 26, morning: false, late: 0, phase: "day" }),
  dusk: light({ altitude: -4, morning: false, late: 0, phase: "dusk" }),
  night: light({ altitude: -40, morning: false, late: 1, phase: "night" }),
};

/** Part way from one light to another. */
export function mixLight(a: Daylight, b: Daylight, t: number): Daylight {
  const mix = (p: number, q: number) => p + (q - p) * t;
  return {
    altitude: mix(a.altitude, b.altitude),
    phase: t < 0.5 ? a.phase : b.phase,
    lampLevel: mix(a.lampLevel, b.lampLevel),
    innerLevel: mix(a.innerLevel, b.innerLevel),
    skyColor: [0, 1, 2].map((k) => mix(a.skyColor[k], b.skyColor[k])) as unknown as Rgb,
    city: Object.fromEntries(PHASES.map((p) => [p, mix(a.city[p], b.city[p])])) as Record<Phase, number>,
  };
}

/**
 * How far to move the clock for "?time=HH:MM", in milliseconds; 0 without one.
 * For looking at the house at another hour. Self-contained, like sunAt.
 */
export function shiftFor(search: string, ms: number): number {
  const m = /[?&]time=(\d{1,2})(?::|%3A)(\d\d)/i.exec(search);
  if (!m) return 0;
  const [h, min] = new Date(ms).toLocaleTimeString("en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit" }).split(":");
  return ((+m[1] - +h) * 60 + (+m[2] - +min)) * 60 * 1000;
}
