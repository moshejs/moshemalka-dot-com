import type { NextApiHandler, NextApiRequest, NextApiResponse } from "next";

/* The two JSON endpoints when things go wrong. Nothing here reaches the
   network: `fetch` is replaced, and the credentials are made up. */

type Answer = { status: number; body: unknown; cache?: string; allow?: string };

async function call(name: "now" | "spotify-top", query: Record<string, string | string[]> = {}, method = "GET"): Promise<Answer> {
  const handler = ((await import(`@/pages/api/${name}`)) as { default: NextApiHandler }).default;
  const headers: Record<string, string> = {};
  const answer: Answer = { status: 0, body: undefined };
  const res = {
    setHeader: (k: string, v: string) => void (headers[k] = v),
    status(code: number) {
      answer.status = code;
      return res;
    },
    json: (body: unknown) => void (answer.body = body),
  };
  await handler({ query, method } as unknown as NextApiRequest, res as unknown as NextApiResponse);
  return { ...answer, cache: headers["Cache-Control"], allow: headers.Allow };
}

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body, text: async () => "" });
const track = { name: "Teardrop", artists: [{ name: "Massive Attack" }], duration_ms: 1 };

/** Spotify in good health, counting what it is asked. */
function healthy() {
  return jest.fn(async (url: string | URL) => {
    await new Promise((r) => setTimeout(r, 5));
    if (String(url).includes("/api/token")) return ok({ access_token: "t", expires_in: 3600 });
    if (String(url).includes("currently-playing")) return ok({ is_playing: true, progress_ms: 0, item: track });
    return ok({ items: [] });
  });
}
const use = (f: unknown) => void (global.fetch = f as typeof fetch);

const env = process.env;
const realFetch = global.fetch;
beforeEach(() => {
  jest.resetModules();
  jest.spyOn(console, "error").mockImplementation(() => {});
  process.env = { ...env, NODE_ENV: "production", SPOTIFY_CLIENT_ID: "x", SPOTIFY_CLIENT_SECRET: "x", SPOTIFY_REFRESH_TOKEN: "x" };
  for (const k of ["KV_REST_API_URL", "UPSTASH_REDIS_REST_URL"]) delete process.env[k];
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  process.env = env;
  global.fetch = realFetch;
});

describe("a provider in trouble", () => {
  it("still answers when Spotify's login can't be reached", async () => {
    use(jest.fn().mockRejectedValue(new Error("ECONNRESET")));
    expect(await call("now")).toMatchObject({ status: 200, body: { spotify: null } });
    expect(await call("spotify-top")).toMatchObject({ status: 200, body: null });
  });

  it("keeps an empty answer at the edge for a minute at most", async () => {
    use(jest.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({}) }));
    expect((await call("spotify-top")).cache).toBe("public, s-maxage=30, stale-while-revalidate=30");
  });

  it("asks again a few seconds later, not at once", async () => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    const down = jest.fn().mockRejectedValue(new Error("down"));
    use(down);
    await call("spotify-top");
    await call("spotify-top");
    expect(down).toHaveBeenCalledTimes(1);
    use(healthy());
    jest.setSystemTime(Date.now() + 6_000);
    expect((await call("spotify-top")).body).toMatchObject({ range: "long_term" });
  });

  it("gives up on one that hangs", async () => {
    const f = healthy();
    use(f);
    await call("now");
    for (const [, init] of f.mock.calls as unknown as [string, RequestInit][]) expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("many visitors at once", () => {
  it("asks Spotify once for all of them", async () => {
    const f = healthy();
    use(f);
    await Promise.all(Array.from({ length: 20 }, () => call("spotify-top")));
    expect(f).toHaveBeenCalledTimes(3); // the login, the artists, the tracks
  });

  it("logs in once for different questions", async () => {
    const f = healthy();
    use(f);
    await Promise.all([call("now"), call("spotify-top"), call("spotify-top", { range: "short_term" })]);
    expect(f.mock.calls.filter(([url]) => String(url).includes("/api/token"))).toHaveLength(1);
  });
});

describe("requests the endpoints were not made for", () => {
  it.each([
    ["now", { x: "1" }],
    ["now", { demo: "playing" }],
    ["now", { constructor: "x" }],
    ["spotify-top", { range: "short_term", x: "1" }],
    ["spotify-top", { range: "../../me" }],
    ["spotify-top", { range: ["short_term", "long_term"] }],
  ] as const)("refuses /api/%s with %j before asking anyone", async (name, query) => {
    const f = healthy();
    use(f);
    expect(await call(name, query as never)).toMatchObject({ status: 400, cache: "no-store" });
    expect(f).not.toHaveBeenCalled();
  });

  it.each(["POST", "PUT", "DELETE", "OPTIONS"])("refuses %s", async (method) => {
    const f = healthy();
    use(f);
    expect(await call("now", {}, method)).toMatchObject({ status: 405, allow: "GET, HEAD" });
    expect(f).not.toHaveBeenCalled();
  });

  it("still serves what the site asks for", async () => {
    use(healthy());
    expect(await call("now")).toMatchObject({ status: 200, body: { spotify: { kind: "playing", track: "Teardrop" } } });
    for (const range of ["short_term", "medium_term", "long_term"]) {
      const top = await call("spotify-top", { range });
      expect(top).toMatchObject({ status: 200, body: { range } });
      expect(top.cache).toBe("public, s-maxage=21600, stale-while-revalidate=86400");
    }
  });
});
