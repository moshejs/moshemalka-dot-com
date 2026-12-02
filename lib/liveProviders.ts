import type { LiveProviders } from "@/components/NowSlot";

/**
 * Which live providers are connected, from the same env the API routes read.
 * Server-only: call it from getStaticProps, so the pages know at build time
 * whether there is anything live to show (and how much space to hold for it).
 */
export function liveProviders(env: NodeJS.ProcessEnv = process.env): LiveProviders {
  return {
    spotify: !!(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET && env.SPOTIFY_REFRESH_TOKEN),
    oura: !!(
      env.OURA_CLIENT_ID &&
      env.OURA_CLIENT_SECRET &&
      (env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL) &&
      (env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN)
    ),
  };
}
