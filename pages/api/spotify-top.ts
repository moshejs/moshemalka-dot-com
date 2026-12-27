import type { NextApiRequest, NextApiResponse } from "next";
import { turnedAway } from "@/lib/apiRequest";
import {
  SPOTIFY_RANGES,
  demoSpotifyTop,
  fetchSpotifyTop,
  type SpotifyRange,
  type SpotifyTop,
} from "@/lib/stats";

export default async function handler(req: NextApiRequest, res: NextApiResponse<SpotifyTop | null>) {
  // ?demo serves fixtures for local design work; never in production.
  const dev = process.env.NODE_ENV !== "production";
  if (turnedAway(req, res, { range: SPOTIFY_RANGES, ...(dev && { demo: true as const }) })) return;
  const range = (req.query.range as SpotifyRange | undefined) ?? "long_term";
  if (dev && req.query.demo !== undefined) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(demoSpotifyTop(range));
  }

  const top = await fetchSpotifyTop(range);
  // Spotify recomputes these windows roughly daily; an empty answer is most
  // likely an outage, so it is asked again within a minute.
  res.setHeader(
    "Cache-Control",
    top ? "public, s-maxage=21600, stale-while-revalidate=86400" : "public, s-maxage=30, stale-while-revalidate=30"
  );
  res.status(200).json(top);
}
