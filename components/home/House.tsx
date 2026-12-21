import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Head from "next/head";
import Link from "next/link";
import Router, { useRouter } from "next/router";
import { DOORS, LIBRARY, ROOMS, SPOTS, VIEWS, poseOf, project, viewFor, type RoomId } from "@/lib/house";
import { loadSnapshot } from "@/components/snapshot";
import { trackStudioClick } from "@/lib/studioClick";
import { GITHUB, LINKEDIN, NPM_PROFILE, STACK_OVERFLOW, STUDIO, STUDIO_NAME } from "@/components/site/parts";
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
  living:
    "A living room in the evening: a cream couch under a framed photograph of a sea cave, a table with a chessboard, a wall of books, a TV, stairs going up, and a city at dusk past the balcony",
  den: "A den: a desk with two screens of code, a chair, and a wall of framed travel photographs",
  bedroom: "A bedroom: a bed between two lamps, a dresser, a framed sunset over a dune, and a balcony over the city",
};

function onHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener("popstate", cb);
  Router.events.on("hashChangeComplete", cb);
  Router.events.on("routeChangeComplete", cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener("popstate", cb);
    Router.events.off("hashChangeComplete", cb);
    Router.events.off("routeChangeComplete", cb);
  };
}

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
  const hash = useSyncExternalStore(
    onHash,
    () => window.location.hash,
    () => "",
  );
  const view = viewFor(path, hash) ?? "living";
  const library = path === LIBRARY;
  /** Something opens beside the view. The library has only the shelf. */
  const page = path !== "/" && !library;
  const room = VIEWS[view].room;

  const stage = useRef<HTMLDivElement>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const live = useRef<Live | null>(null);
  const now = useRef({ view, page });
  const [track, setTrack] = useState<string | null>(null);

  useEffect(() => {
    const was = now.current;
    now.current = { view, page };
    if (!live.current || (was.view === view && was.page === page)) return;
    // the page waits, unseen, until you are standing in front of the thing
    const html = document.documentElement;
    html.dataset.walking = "true";
    void live.current.goTo(view, coverOf(page)).then(() => {
      if (now.current.view === view) delete html.dataset.walking;
    });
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

    const teardown = () => {
      live.current?.dispose();
      live.current = null;
      setLiveHouse(null);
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
          onLost: teardown,
        });
      } catch {
        host.querySelector("canvas")?.remove();
        return;
      }
      setLiveHouse(live.current);
      const s = await song;
      if (s) live.current?.play(s);
    };
    const idle = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(() => void start(), { timeout: 2500 });
      else setTimeout(() => void start(), 300);
    };
    const phone = window.matchMedia("(max-width: 1099px), (pointer: coarse)").matches;
    const events = ["scroll", "pointerdown", "touchstart", "keydown"] as const;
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

  const here = ROOMS.find((r) => r.id === room)!;
  return (
    <div className="c-house" data-page={page || undefined}>
      {/* The still is the largest thing on every page, so it is asked for before the fonts and scripts. */}
      <Head>
        {page ? null : <link key="still-tall" rel="preload" as="image" href={`/house/${view}-tall.webp`} media="(max-aspect-ratio: 1/1)" fetchPriority="high" />}
        <link key="still" rel="preload" as="image" href={`/house/${view}.webp`} media={page ? undefined : "not all and (max-aspect-ratio: 1/1)"} fetchPriority="high" />
      </Head>
      <div className="c-house__stage" ref={stage}>
        <picture key={view}>
          {page ? null : <source media="(max-aspect-ratio: 1/1)" srcSet={`/house/${view}-tall.webp`} width="1100" height="1100" />}
          <img
            className="c-house__still"
            src={`/house/${view}.webp`}
            alt={page || library ? "" : ALT[room]}
            width={page ? 1300 : 2400}
            height="1000"
            fetchPriority="high"
          />
        </picture>
      </div>
      <header className="c-rooms">
        <nav aria-label="Rooms">
          {DOORS.map((d) => (
            <Link
              key={d.href}
              href={d.href}
              className="c-rooms__room"
              aria-current={d.room === (library ? "library" : room) ? (page ? "true" : "page") : undefined}
            >
              {d.name}
            </Link>
          ))}
        </nav>
      </header>
      {page || library ? null : (
        <main className="c-home" id="top">
          <div className="c-home__words">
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
            <p className="c-home__line">{here.line}</p>
            <p className="c-home__hint">Drag to look around.</p>
          </div>
          {room === "living" ? (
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
                className="c-spot"
                data-spot={s.id}
                hidden={s.room !== room}
                style={s.style}
                ref={(el) => {
                  if (el) labels.current.set(s.id, el);
                  else labels.current.delete(s.id);
                }}
              >
                <span className="c-spot__title">{s.title}</span>
                <span className="c-spot__object">{s.id === "tv" && track ? track : s.object}</span>
              </Link>
            ))}
          </nav>
        </main>
      )}
    </div>
  );
}
