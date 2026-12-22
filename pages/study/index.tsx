import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GetStaticProps } from "next";
import Head from "next/head";
import Link from "next/link";
import type { Book, Library } from "@/lib/library/types";
import BookCard from "@/components/home/BookCard";
import type { Volume } from "@/components/home/hand";
import { liveHouse, onLiveHouse } from "@/components/home/live";
import shelf from "@/data/shelf.json";
import { colorFromString } from "@/lib/colorFromString";
import { poseOf } from "@/lib/house";
import { bookAt } from "@/lib/shelf";
import { garamond, studyFontVars } from "@/lib/studyFonts";

type Props = { library: Library; source: "library" | "demo" };

export const getStaticProps: GetStaticProps<Props> = async () => {
  // Imported here so fs never reaches the client bundle.
  const { loadLibrary } = await import("@/lib/library/load");
  return { props: loadLibrary() };
};

/** The screen the card takes: the right on a desk, the bottom half of a phone. */
const cardCover = () =>
  window.innerWidth < 900 ? { right: 0, bottom: window.innerHeight * 0.5 } : { right: 580, bottom: 0 };

/**
 * The library is the bookcase in the living room. This page stands you in
 * front of it: point at a spine to read it, click to take the book down. The
 * house moves the book; which one you are pointing at is worked out here, so
 * it also answers over the still picture, before any 3D has loaded.
 */
export default function LibraryPage({ library, source }: Props) {
  const [pulledId, setPulledId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const tagRef = useRef<HTMLDivElement>(null);

  const byId = useMemo(() => new Map(library.books.map((b) => [b.id, b])), [library]);
  const volumes = useMemo(() => {
    const map = new Map<string, Volume>();
    for (const at of shelf) {
      const b = byId.get(at.id);
      if (b) map.set(b.id, { ...at, ...lettering(b) });
    }
    return map;
  }, [byId]);
  const shelves = useMemo(
    () => library.shelves.map((s) => ({ ...s, books: library.books.filter((b) => b.shelf === s.id) })),
    [library],
  );

  const pulled = pulledId ? (byId.get(pulledId) ?? null) : null;
  // No tag while a book is in hand: attention stays on it.
  const hovered = !pulled && hoverId ? byId.get(hoverId) : undefined;

  // The shelf runs in the order the library is filed.
  const step = useCallback(
    (delta: -1 | 1) =>
      setPulledId((id) => {
        const i = shelf.findIndex((b) => b.id === id);
        return i < 0 ? id : shelf[(i + delta + shelf.length) % shelf.length].id;
      }),
    [],
  );
  const close = useCallback(() => setPulledId(null), []);
  const any = () => setPulledId(shelf[Math.floor(Math.random() * shelf.length)].id);

  // Tell the house, now or once it has loaded.
  useEffect(() => {
    const tell = () => {
      const house = liveHouse();
      if (!house) return;
      house.shelve(shelf, garamond.style.fontFamily);
      house.take(pulledId ? (volumes.get(pulledId) ?? null) : null, pulledId ? cardCover() : { right: 0, bottom: 0 });
    };
    tell();
    const off = onLiveHouse(tell);
    window.addEventListener("resize", tell);
    return () => {
      off();
      window.removeEventListener("resize", tell);
    };
  }, [pulledId, volumes]);
  useEffect(() => {
    liveHouse()?.point(!pulledId && hoverId ? (volumes.get(hoverId) ?? null) : null);
  }, [hoverId, pulledId, volumes]);
  useEffect(
    () => () => {
      liveHouse()?.point(null);
      liveHouse()?.take(null, { right: 0, bottom: 0 });
    },
    [],
  );

  // The house is outside this page, so listen to it directly.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".c-house");
    if (!el) return;
    let down: { x: number; y: number } | null = null;
    const under = (e: PointerEvent) => {
      if ((e.target as Element).closest("a, button") || document.documentElement.dataset.walking) return null;
      const w = window.innerWidth;
      const h = el.querySelector(".c-house__stage")!.clientHeight;
      const pose = liveHouse()?.pose() ?? poseOf("library", w < h ? "tall" : "wide");
      return bookAt(shelf, pose, (e.clientX - w / 2) / h, (e.clientY - h / 2) / h, e.pointerType === "mouse" ? 0 : 0.014);
    };
    const onDown = (e: PointerEvent) => (down = e.button ? null : { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      const from = down;
      down = null;
      if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) return; // that was a look around
      setHoverId(null);
      // with a book in hand, a click anywhere puts it back
      setPulledId((id) => (id ? null : (under(e)?.id ?? null)));
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (tagRef.current) tagRef.current.style.transform = `translate(${Math.min(e.clientX + 16, window.innerWidth - 300)}px, ${e.clientY + 18}px)`;
      const b = e.buttons ? null : under(e);
      el.style.cursor = b ? "pointer" : "";
      setHoverId(b?.id ?? null);
    };
    const onLeave = () => setHoverId(null);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.style.cursor = "";
    };
  }, []);

  return (
    <>
      <Head>
        <title>{LIBRARY_TITLE}</title>
        <meta name="description" content={LIBRARY_DESCRIPTION} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
        <link rel="canonical" href={`${SITE_URL}/study`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Moshe Malka" />
        <meta property="og:url" content={`${SITE_URL}/study`} />
        <meta property="og:title" content={LIBRARY_TITLE} />
        <meta property="og:description" content={LIBRARY_DESCRIPTION} />
        <meta property="og:image" content={LIBRARY_OG} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={LIBRARY_OG_ALT} />
        <meta property="og:locale" content="en_US" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={LIBRARY_TITLE} />
        <meta name="twitter:description" content={LIBRARY_DESCRIPTION} />
        <meta name="twitter:image" content={LIBRARY_OG} />
        <meta name="twitter:image:alt" content={LIBRARY_OG_ALT} />
        {source === "library" && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(libraryStructuredData(library)) }}
          />
        )}
      </Head>
      <main className={`study ${studyFontVars} c-library`}>
        <div className={`c-home__words ${pulled ? "c-library__words--away" : ""}`}>
          <h1 className="c-name">Library</h1>
          <p className="c-home__line">
            {source === "demo"
              ? "A sample shelf. The real library isn’t published yet."
              : `${library.books.length} books, shelved by subject. Take one down.`}
          </p>
          <div className="c-home__hint" data-nosnippet="">
            Drag to see the rest of the shelf.
          </div>
          <p className="c-library__ways">
            <button type="button" onClick={any}>
              Pick one for me
            </button>
            <Link href="/books">See them as a list</Link>
          </p>
        </div>

        <div ref={tagRef} aria-hidden className={`study-tag ${hovered ? "study-tag--on" : ""}`}>
          {hovered ? (
            <>
              <span className="study-tag__title">{hovered.title}</span>
              {hovered.authors[0] ? <span className="study-tag__by">{hovered.authors[0]}</span> : null}
            </>
          ) : null}
        </div>

        <BookCard book={pulled} onClose={close} onStep={step} />

        {/* The shelf is drawn on a canvas, which assistive tech can't read, so
            the catalogue is here too as plain lists, rendered on the server. */}
        {source === "library" && (
          <section className="sr-only" aria-label="Catalogue">
            <h2>Every book on the shelf</h2>
            {shelves.map((s) => (
              <div key={s.id}>
                <h3>{s.label}</h3>
                <ul>
                  {s.books.map((b) => (
                    <li key={b.id}>
                      <cite>{b.title}</cite>
                      {b.authors.length > 0 && ` by ${b.authors.join(", ")}`}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}
      </main>
    </>
  );
}

const SITE_URL = "https://moshemalka.com";
const LIBRARY_TITLE = "Library: The Books on Moshe Malka's Shelf";
// The shelf itself, captured by scripts/room-poster.mjs.
const LIBRARY_OG = `${SITE_URL}/og-library.jpg`;
const LIBRARY_OG_ALT =
  "A walnut bookcase filled with Moshe Malka's books, their titles lettered on the spines.";
const LIBRARY_DESCRIPTION =
  "The bookcase in Moshe Malka's living room, in 3D: the books he's read, from Knuth to Kahneman, to take down and look at.";

/**
 * The @ids match the homepage's graph so both pages describe one Person; the
 * Person and WebSite nodes are repeated here because each page is read alone.
 */
function libraryStructuredData(library: Library) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: "Moshe Malka",
        url: `${SITE_URL}/`,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: "Moshe Malka",
        publisher: { "@id": `${SITE_URL}/#person` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE_URL}/study#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Library", item: `${SITE_URL}/study` },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}/study#webpage`,
        url: `${SITE_URL}/study`,
        name: LIBRARY_TITLE,
        description: LIBRARY_DESCRIPTION,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        breadcrumb: { "@id": `${SITE_URL}/study#breadcrumb` },
        about: { "@id": `${SITE_URL}/#person` },
        author: { "@id": `${SITE_URL}/#person` },
        inLanguage: "en",
        mainEntity: {
          "@type": "ItemList",
          name: "Books Moshe Malka has read",
          numberOfItems: library.books.length,
          itemListElement: library.books.map((b, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "Book",
              name: b.title,
              ...(b.authors.length && {
                author: b.authors.map((name) => ({ "@type": "Person", name })),
              }),
              ...((b.isbn13 ?? b.isbn10) && { isbn: b.isbn13 ?? b.isbn10 }),
            },
          })),
        },
      },
    ],
  };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** What the shelf's lettering needs; the same choices as scripts/house/spines.mjs. */
function lettering(b: Book) {
  const h = hash(b.id);
  const pages = b.pageCount ?? 260 + (h % 200);
  return {
    title: b.title,
    author: b.authors[0] ?? "",
    color: b.spineColor ?? colorFromString(b.title),
    hard: pages > 420 || h % 3 === 0,
    coverUrl: b.coverUrl,
  };
}
