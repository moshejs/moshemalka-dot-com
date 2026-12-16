import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { GetStaticProps } from "next";
import { Leave, SiteFoot } from "@/components/site/Page";
import { LiveProvidersContext, NowSlot, type LiveProviders } from "@/components/NowSlot";

// The Oura bands; client-only, since they poll. Until each
// chunk loads (and on the server) they render an empty slot of their measured
// height, so the footer doesn't shift when data lands.
const NowStrip = dynamic(() => import("@/components/LiveStats").then((m) => m.NowStrip), {
  ssr: false,
  loading: () => <NowSlot band="week" />,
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
const NOW_TITLE = "Now: Moshe Malka's Year in Numbers, Week by Week";
const NOW_DESCRIPTION =
  "The last 52 weeks of Moshe Malka's steps, sleep and readiness from his Oura ring, as weekly averages: the latest week against the year, and the patterns in it.";
const OG_ALT = "Moshe Malka: a living room in the evening, with a chessboard, a wall of books and a city past the balcony";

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
 * /now: the year in numbers. The music half moved to /music when the homepage
 * became a house with a page per room (owner direction, 2026-12-14).
 */
export default function NowPage({ live, year }: Props) {
  const connected = live.oura;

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

      <main className="c-page">
        <Leave path="/now" />
        <div className="c-nowpage__head">
          <h1 className="c-nowpage__h1">Now</h1>
          <p className="c-nowpage__lede">
            The last year of steps, sleep and readiness from my Oura ring, as weekly averages,
            published a week behind. What I&rsquo;m listening to has{" "}
            <Link href="/music">its own page</Link>.
          </p>
        </div>

        <div className="c-dash">
          <LiveProvidersContext.Provider value={live}>
            <NowStrip show="week" />
            <NowTrends />
            <NowPatterns />
          </LiveProvidersContext.Provider>
          {/* Nothing connected in this build (local or CI). Hidden in CSS when
              a band renders beside it, as with ?signal= demo data in dev. */}
          {connected ? null : (
            <p className="c-nowpage__empty">
              Oura isn&rsquo;t connected to this build, so there&rsquo;s nothing live to show here.
            </p>
          )}
        </div>

        <SiteFoot year={year} />
      </main>
    </>
  );
}
