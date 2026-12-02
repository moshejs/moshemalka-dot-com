import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { GetStaticProps } from "next";
import { LiveProvidersContext, NowSlot, type LiveProviders } from "@/components/NowSlot";

// The live Spotify + Oura bands; client-only, since they poll. Until each
// chunk loads (and on the server) they render an empty slot of their measured
// height, so the footer doesn't shift when data lands.
const NowStrip = dynamic(() => import("@/components/LiveStats").then((m) => m.NowStrip), {
  ssr: false,
  loading: () => <NowSlot band="live" />,
});
const NowTrends = dynamic(() => import("@/components/LiveStats").then((m) => m.NowTrends), {
  ssr: false,
  loading: () => <NowSlot band="trends" />,
});
const NowPatterns = dynamic(() => import("@/components/Insights").then((m) => m.NowPatterns), {
  ssr: false,
  loading: () => <NowSlot band="patterns" />,
});

const SITE_URL = "https://moshemalka.com";
const EMAIL = "hello@moshemalka.com";
const NOW_TITLE = "Now: What Moshe Malka Is Listening To, and His Year in Numbers";
const NOW_DESCRIPTION =
  "What Moshe Malka is listening to right now, live from Spotify, and the last 52 weeks of steps, sleep and readiness from his Oura ring, as weekly averages.";
const OG_ALT = "Moshe Malka — Founder & principal engineer, Quentin.Code";

/**
 * The @ids match the homepage's graph so both pages describe one Person; the
 * Person and WebSite nodes are repeated here because each page is read alone.
 */
const STRUCTURED_DATA = {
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
      "@id": `${SITE_URL}/now#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Now", item: `${SITE_URL}/now` },
      ],
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/now#webpage`,
      url: `${SITE_URL}/now`,
      name: NOW_TITLE,
      description: NOW_DESCRIPTION,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      breadcrumb: { "@id": `${SITE_URL}/now#breadcrumb` },
      about: { "@id": `${SITE_URL}/#person` },
      author: { "@id": `${SITE_URL}/#person` },
      inLanguage: "en",
    },
  ],
};

type Props = { live: LiveProviders; year: number };

export const getStaticProps: GetStaticProps<Props> = async () => {
  // Imported here so the env reads never reach the client bundle.
  const { liveProviders } = await import("@/lib/liveProviders");
  return { props: { live: liveProviders(), year: new Date().getFullYear() } };
};

/**
 * /now: the live side of the site. It used to sit between the homepage hero
 * and the career history; it has its own page so the homepage leads with the
 * work (owner decision, 2026-12-02).
 */
export default function NowPage({ live, year }: Props) {
  const connected = live.spotify || live.oura;

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{NOW_TITLE}</title>
        <meta name="description" content={NOW_DESCRIPTION} />
        <link rel="canonical" href={`${SITE_URL}/now`} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
        <meta name="author" content="Moshe Malka" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Moshe Malka" />
        <meta property="og:url" content={`${SITE_URL}/now`} />
        <meta property="og:title" content={NOW_TITLE} />
        <meta property="og:description" content={NOW_DESCRIPTION} />
        <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={OG_ALT} />
        <meta property="og:locale" content="en_US" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={NOW_TITLE} />
        <meta name="twitter:description" content={NOW_DESCRIPTION} />
        <meta name="twitter:image" content={`${SITE_URL}/og-image.jpg`} />
        <meta name="twitter:image:alt" content={OG_ALT} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
      </Head>

      <header className="c-nav">
        <div className="c-nav__inner">
          <Link className="c-nav__mark" href="/">
            Moshe Malka
          </Link>
          <nav className="c-nav__links" aria-label="Site">
            <Link href="/#work">Work</Link>
            <Link href="/#open-source">Open source</Link>
            <Link href="/#studio">Studio</Link>
            <Link href="/now" aria-current="page">
              Now
            </Link>
          </nav>
          <a className="c-btn c-btn--primary c-btn--sm" href={`mailto:${EMAIL}`}>
            Email me
          </a>
        </div>
      </header>

      <main className="c-page">
        <div className="c-nowpage__head">
          <h1 className="c-nowpage__h1">Now</h1>
          <p className="c-nowpage__lede">
            What I&rsquo;m listening to, live from Spotify, and the last year of steps, sleep and
            readiness from my Oura ring. The Oura numbers are weekly averages, published a week
            behind.
          </p>
        </div>

        <div className="c-dash">
          <LiveProvidersContext.Provider value={live}>
            <NowStrip />
            <NowTrends />
            <NowPatterns />
          </LiveProvidersContext.Provider>
          {/* Nothing connected in this build (local or CI). Hidden in CSS when
              a band renders beside it, as with ?signal= demo data in dev. */}
          {connected ? null : (
            <p className="c-nowpage__empty">
              Spotify and Oura aren&rsquo;t connected to this build, so there&rsquo;s nothing live
              to show here.
            </p>
          )}
        </div>

        <footer className="c-foot c-nowpage__foot">
          <p>© {year} Moshe Malka · New York City</p>
          <ul className="c-links" aria-label="More">
            <li>
              <Link href="/">Home</Link>
            </li>
            <li>
              <Link href="/study">The Study</Link>
            </li>
          </ul>
        </footer>
      </main>
    </>
  );
}
