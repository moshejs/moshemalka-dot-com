export type Time = { h: number; m: number; s: number };

/** The wall-clock time in New York, now unless told otherwise; h is 0–11, s is fractional. */
export function nyTime(now = new Date()): Time {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { h: get("hour") % 12, m: get("minute"), s: get("second") + now.getMilliseconds() / 1000 };
}

/** Hand angles in clockwise degrees from twelve. */
export function handAngles(t: Time): { hour: number; minute: number; second: number } {
  return {
    hour: (t.h + t.m / 60) * 30,
    minute: (t.m + t.s / 60) * 6,
    second: t.s * 6,
  };
}

/**
 * The angle equal to `target` (mod 360) that is closest to `current`, so a
 * hand that has gone round many times takes the short way to its next mark.
 */
export function nearestEquivalent(target: number, current: number): number {
  return target + 360 * Math.round((current - target) / 360);
}
