import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { DOORS, LIBRARY, ROOMS, SPOTS, STANDS, VIEWS, leaves, poseOf, project, viewFor, type RoomId, type ViewId } from "@/lib/house";
import { OPENS, opensAt, type OpenId } from "@/lib/opens";
import { loadSnapshot } from "@/components/snapshot";
import { trackStudioClick } from "@/lib/studioClick";
import { GITHUB, LINKEDIN, NPM_PROFILE, STACK_OVERFLOW, STUDIO, STUDIO_NAME } from "@/components/site/parts";
import { phaseNow, forced, stillHtml } from "@/lib/still";
import type { Phase } from "@/lib/daylight";
import { useHash } from "@/lib/useHash";
import { canWebGL } from "@/lib/webgl";
import { setLiveHouse } from "./live";
import type { Cover, House as Live } from "./mount";

/** Resting views are worked out on the server, so a label sits on its thing
    over the still picture as well as in the live house. */
const PLACED = SPOTS.map((s) => {
  const wide = project(s.at, poseOf(s.room, "wide"))!;
  const tall = project(s.at, poseOf(s.room, "tall"))!;
  return {
    ...s,
    style: {
      "--wx": wide.x.toFixed(4),
      "--wy": wide.y.toFixed(4),
      "--tx": tall.x.toFixed(4),
      "--ty": tall.y.toFixed(4),
    } as CSSProperties,
  };
});

const ALT: Record<RoomId, string> = {
  entry: "A front hall: a white front door in a muted blue wall, with a narrow white cabinet beside it",
  kitchen: "A kitchen: pale wood cupboards, a black stone counter with a fondue pot and a love letter on it, and black stools",
  living:
    "A living room: a grey reclining sofa under a framed photograph of a sea cave, a chessboard on a round table, a wall of books, a TV, stairs going up, and a city past the balcony",
  den: "A den: a painting of the name Moshe over a desk with two of his projects on its screens, a cream recliner, a turning bookcase, and a wall of framed travel photographs",
  bedroom: "A bedroom: a bed between two lamps, a white dresser with a watch on it, a stand with two suit jackets, and a balcony over the city",
};

const STAND_ALT: Partial<Record<ViewId, string>> = {
  balcony: "The balcony: a black rail, and the city past it",
  fridge: "An open fridge with milk, eggs, cheese, greens and jars in it",
  stove: "A steel stove with four burners under a microwave, and a sink beside it",
  pot: "A fondue pot over its flame on a black counter, with forks and a cube of bread beside it",
};

/** Whether the page has come alive: until then the picture is the page's own. */
let hydrated = false;

/** The still picture, put in once; see lib/still.ts. */
function Still({ view, phase, alt, page }: { view: ViewId; phase: Phase | null; alt: string; page: boolean }) {
  const [html] = useState(() => stillHtml(view, phase ?? (hydrated ? phaseNow() : null), alt, page));
  return <div className="c-house__picture" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />;
}

/** How long a page waits for you to get there, in milliseconds. */
const PATIENCE = 2200;

/** What the open page covers. Wide: a panel on the right. Phone: a sheet below. */
function coverOf(page: boolean): Cover {
  if (!page) return { right: 0, bottom: 0 };
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w < 900) return { right: 0, bottom: h * 0.54 };
  return { right: Math.min(760, w * 0.54), bottom: 0 };
}

/**
 * The house every page is in. It stays mounted while pages change: the URL
 * says what you came to see, the camera walks there, and the page opens beside
 * it. Until the 3D loads, and where it can't, each view is a still picture.
 */
export function House({ spotify }: { spotify: boolean }) {
  const router = useRouter();
  const path = router.pathname;
  const hash = useHash();
  const view = viewFor(path, hash) ?? "living";
  const library = path === LIBRARY;
  /** Something opens beside the view. The library has only the shelf. */
  const page = path !== "/" && !library;
  const room = VIEWS[view].room;
  const stand = page ? undefined : STANDS.find((s) => s.id === view);

  const stage = useRef<HTMLDivElement>(null);
  const doors = useRef<HTMLElement>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const live = useRef<Live | null>(null);
  const now = useRef({ view, page });
  /** The live house is up, so things in it can be used. */
  const [alive, setAlive] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<OpenId>>(() => new Set());
  /** Press a thing: use it from here, or walk up to it first. */
  const touch = (id: OpenId) => {
    const o = OPENS.find((o) => o.id === id)!;
    if (o.from.includes(now.current.view)) live.current?.open(id);
    else if (o.up) void router.push(o.up.href);
  };
  const touched = useRef(touch);
  useEffect(() => {
    touched.current = touch;
  });
  const [track, setTrack] = useState<string | null>(null);
  /** Set once the hour has moved on since the page came; until then the still knows. */
  const [phase, setPhase] = useState<Phase | null>(null);

  useEffect(() => {
    hydrated = true;
    const html = document.documentElement;
    let was = (html.dataset.phase as Phase | undefined) ?? phaseNow();
    const tick = () => {
      const is = phaseNow();
      html.dataset.phase = is;
      if (is !== was) setPhase((was = is));
    };
    const timer = setInterval(tick, 60_000);
    const seen = () => document.hidden || tick();
    document.addEventListener("visibilitychange", seen);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", seen);
    };
  }, []);
  // a link straight to a room: the page was written for another, so its words waited
  useEffect(() => {
    delete document.documentElement.dataset.arriving;
  }, [view]);

  useEffect(() => {
    const was = now.current;
    now.current = { view, page };
    if (!live.current || (was.view === view && was.page === page)) return;
    // the page waits, unseen, until you are standing in front of the thing
    const html = document.documentElement;
    html.dataset.walking = "true";
    // but not for the whole of a long walk: there is something to read
    const soon = page ? setTimeout(() => (html.dataset.walking = "far"), PATIENCE) : undefined;
    void live.current.goTo(view, coverOf(page)).then(() => {
      clearTimeout(soon);
      if (now.current.view === view) delete html.dataset.walking;
    });
    return () => clearTimeout(soon);
  }, [view, page]);

  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    const poster = new URLSearchParams(window.location.search).has("poster");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let cancelled = false;

    const song = spotify && !poster ? loadSnapshot().then((s) => s?.spotify ?? null) : Promise.resolve(null);
    void song.then((s) => {
      if (s && !cancelled) setTrack(`${s.track}, ${s.artist}`);
    });
    if (!poster && (saveData || !canWebGL(false))) return () => void (cancelled = true);

    // a visitor keeps the still, and needn't know; the scripts that check the house do
    const watched = poster || new URLSearchParams(window.location.search).has("watch");
    const report = (e: unknown) => watched && console.error(e);
    const teardown = (why?: unknown) => {
      if (why) report(why);
      live.current?.dispose();
      live.current = null;
      setLiveHouse(null);
      setAlive(false);
      setOpen(new Set());
      delete document.documentElement.dataset.walking;
    };
    const start = async () => {
      if (cancelled) return;
      const [{ mountHouse }] = await Promise.all([import("./mount"), document.fonts.ready]);
      if (cancelled) return;
      try {
        live.current = mountHouse(host, {
          labels: labels.current,
          font: getComputedStyle(host).fontFamily,
          start: now.current.view,
          cover: poster ? { right: 0, bottom: 0 } : coverOf(now.current.page),
          poster,
          phase: forced(window.location.search) ?? (document.documentElement.dataset.phase as Phase | undefined) ?? phaseNow(),
          onOpen: setOpen,
          onTouch: (id) => touched.current(id),
          onLost: teardown,
        });
      } catch (e) {
        host.querySelector("canvas")?.remove();
        report(e);
        return;
      }
      setLiveHouse(live.current);
      setAlive(!poster);
      // for scripts/room-poster.mjs, which lights it, and scripts/walk-check.mjs, which watches it walk
      if (watched) (window as Window & { __house?: Live }).__house = live.current;
      const s = await song;
      if (s) live.current?.play(s);
    };
    const idle = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(() => void start(), { timeout: 2500 });
      else setTimeout(() => void start(), 300);
    };
    const phone = window.matchMedia("(max-width: 1099px), (pointer: coarse)").matches;
    // not "scroll": a link to a #part scrolls by itself, before anyone has touched the page
    const events = ["wheel", "pointerdown", "touchstart", "keydown"] as const;
    const unlisten = () => events.forEach((e) => window.removeEventListener(e, wake));
    function wake() {
      unlisten();
      idle();
    }
    const begin = () => {
      if (!phone || poster) idle();
      else events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    };
    const onResize = () => live.current?.cover(coverOf(now.current.page));
    window.addEventListener("resize", onResize);
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", begin);
      window.removeEventListener("resize", onResize);
      unlisten();
      teardown();
    };
  }, [spotify]);

  const door = library ? "library" : room;
  // on a phone the switcher is wider than the screen: keep the room you are in on it
  useEffect(() => {
    const nav = doors.current;
    const at = nav?.querySelector<HTMLElement>("[aria-current]");
    // unless someone is on their way along it by keyboard
    if (nav && at && !nav.contains(document.activeElement)) nav.scrollTo({ left: at.offsetLeft - (nav.clientWidth - at.offsetWidth) / 2 });
  }, [door]);

  const here = ROOMS.find((r) => r.id === room)!;
  return (
    <div className="c-house" data-page={page || undefined}>
      <div className="c-house__stage" ref={stage}>
        <Still key={`${view}|${page}|${phase ?? ""}`} view={view} phase={phase} alt={page || library ? "" : (STAND_ALT[view] ?? ALT[room])} page={page} />
      </div>
      <header className="c-rooms">
        <nav aria-label="Rooms" ref={doors}>
          {DOORS.map((d) => (
            <Link
              key={d.href}
              href={d.href}
              className="c-rooms__room"
              aria-current={d.room === door ? (page ? "true" : "page") : undefined}
              onFocus={(e) => e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
            >
              {d.name}
            </Link>
          ))}
        </nav>
      </header>
      {page || library ? null : (
        <main className="c-home" id="top">
          <div className="c-home__words" data-stand={stand ? "" : undefined}>
            {/* His face, in the page itself and not only on the wall of the 3D
                room, so a visitor and a search engine both see whose home this
                is. The same photograph as the Person image in pages/index.tsx. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="c-home__face"
              src="/house/portrait-440.webp"
              srcSet="/house/portrait-96.webp 96w, /house/portrait-192.webp 192w, /house/portrait-440.webp 440w"
              sizes="(max-width: 600px) 48px, 64px"
              alt="Portrait of Moshe Malka"
              width="440"
              height="440"
              decoding="async"
            />
            <h1 className="c-name">Moshe Malka</h1>
            <p className="c-home__line">{stand?.line ?? here.line}</p>
            {stand ? (
              <Link className="c-home__back" href={stand.back.href}>
                {stand.back.name}
              </Link>
            ) : null}
            {/* Hints and captions are for someone in the room, not for a search result. */}
            <div className="c-home__hint" data-nosnippet="">
              {alive && opensAt(view).some((o) => o.id !== "balcony") ? "Drag to look around. Tap a dot to use what it is on." : "Drag to look around."}
            </div>
          </div>
          {view === "living" ? (
            // Who this is, in words a visitor and a crawler can both read: the
            // structured data in pages/index.tsx says the same thing, and markup
            // should describe what the page shows. It sits under the room
            // switcher, clear of the labels in the room, so it stays short:
            // three lines at 360px wide.
            <p className="c-home__bio">
              New York City software engineer since 2008, founder of{" "}
              <a href={STUDIO} rel="me noopener" onClick={() => trackStudioClick("home_bio")}>
                {STUDIO_NAME}
              </a>. Also on{" "}
              <a href={LINKEDIN} rel="me noopener">LinkedIn</a>,{" "}
              <a href={GITHUB} rel="me noopener">GitHub</a>,{" "}
              <a href={NPM_PROFILE} rel="me noopener">npm</a> and{" "}
              <a href={STACK_OVERFLOW} rel="me noopener">Stack Overflow</a>.
            </p>
          ) : null}
          <nav className="c-home__spots" aria-label="Things in the house">
            {PLACED.map((s) => (
              <Link
                key={s.id}
                href={s.href}
                {...(leaves(s.href) ? { target: "_blank", rel: "noopener" } : {})}
                className="c-spot"
                data-spot={s.id}
                hidden={s.room !== view}
                style={s.style}
                ref={(el) => {
                  if (el) labels.current.set(s.id, el);
                  else labels.current.delete(s.id);
                }}
              >
                <span className="c-spot__title">{s.title}</span>
                <span className="c-spot__object" data-nosnippet="">{s.id === "tv" && track ? track : s.object}</span>
              </Link>
            ))}
          </nav>
          {alive ? (
            // What opens. It takes the live house, so there is nothing here before it.
            <div className="c-home__spots" role="group" aria-label="Things you can use here">
              {opensAt(view).map((o) => {
                const near = o.from.includes(view);
                const name = near ? o.names[open.has(o.id) ? 1 : 0] : o.up!.name;
                return name ? (
                  <button
                    key={o.id}
                    type="button"
                    className="c-touch"
                    onClick={() => touch(o.id)}
                    ref={(el) => {
                      if (el) labels.current.set(`open-${o.id}`, el);
                      else labels.current.delete(`open-${o.id}`);
                    }}
                  >
                    <span>{name}</span>
                  </button>
                ) : null;
              })}
            </div>
          ) : null}
        </main>
      )}
    </div>
  );
}
