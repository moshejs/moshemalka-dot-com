import type { NextApiRequest, NextApiResponse } from "next";

/**
 * Turns away what the JSON endpoints were not made for, before it costs
 * anything. The CDN keeps one answer per query string and that can't be
 * configured, so a made-up `?x=1` would otherwise skip the cache and reach
 * Spotify or Oura every time. `allowed` lists each parameter with its values,
 * or `true` for any. Returns whether the request was answered here.
 */
export function turnedAway(
  req: NextApiRequest,
  res: NextApiResponse,
  allowed: Record<string, readonly string[] | true> = {}
): boolean {
  const refuse = (status: number, error: string) => {
    res.setHeader("Cache-Control", "no-store");
    res.status(status).json({ error });
    return true;
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return refuse(405, "Method not allowed");
  }
  const fits = Object.entries(req.query).every(([name, value]) => {
    const values = Object.hasOwn(allowed, name) ? allowed[name] : undefined;
    return values === true || (typeof value === "string" && !!values?.includes(value));
  });
  return fits ? false : refuse(400, "Unknown query");
}
