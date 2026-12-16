import Head from "next/head";
import Link from "next/link";
import type { GetStaticProps } from "next";
import { Leave, SiteFoot } from "@/components/site/Page";
import { Thread } from "@/components/Thread";
import downloads from "@/data/npm-downloads.json";
import {
  LEDGER,
  LEDGER_CHECKED,
  LEDGER_SECTIONS,
  STATUS_LABEL,
  addressOf,
  entriesIn,
  formatDay,
  statusTally,
  type LedgerEntry,
  type LedgerStatus,
  type NpmDownloads,
} from "@/lib/ledger";
import { OSS_PACKAGES } from "@/lib/portfolio";

const SITE_URL = "https://moshemalka.com";
const EMAIL = "hello@moshemalka.com";
const PATH = "/projects";
const TITLE = "Projects by Moshe Malka: Everything, With Its Real Status";
const DESCRIPTION =
  "Every project Moshe Malka has put at a public address: products, client builds, npm packages and experiments, each with its status today and real download counts.";
const OG_ALT = "Moshe Malka: a living room in the evening, with a chessboard, a wall of books and a city past the balcony";

const NPM: NpmDownloads = downloads;

/** Packages by downloads in the period, most first; ties by name. */
const PACKAGES = OSS_PACKAGES.map((p) => ({ ...p, downloads: NPM.packages[p.name] ?? 0 })).sort(
  (a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name),
);
const NPM_TOTAL = PACKAGES.reduce((sum, p) => sum + p.downloads, 0);
/** Where the long tail starts: packages under this are mostly automated traffic. */
const QUIET = 100;
const QUIET_COUNT = PACKAGES.filter((p) => p.downloads < QUIET).length;

const fmt = (n: number) => n.toLocaleString("en-US");

/** Is this link on this site (rendered with next/link, same tab)? */
const internalPath = (url: string) => (url.startsWith(`${SITE_URL}/`) ? url.slice(SITE_URL.length) : null);

/**
 * The @ids match the homepage's graph so every page describes one Person; the
 * Person and WebSite nodes are repeated here because each page is read alone.
 */
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Person", "@id": `${SITE_URL}/#person`, name: "Moshe Malka", url: `${SITE_URL}/` },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "Moshe Malka",
      publisher: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${SITE_URL}${PATH}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Projects", item: `${SITE_URL}${PATH}` },
      ],
    },
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}${PATH}#webpage`,
      url: `${SITE_URL}${PATH}`,
      name: TITLE,
      description: DESCRIPTION,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      breadcrumb: { "@id": `${SITE_URL}${PATH}#breadcrumb` },
      about: { "@id": `${SITE_URL}/#person` },
      author: { "@id": `${SITE_URL}/#person` },
      inLanguage: "en",
      dateModified: LEDGER_CHECKED,
      mainEntity: { "@id": `${SITE_URL}${PATH}#list` },
    },
    {
      "@type": "ItemList",
      "@id": `${SITE_URL}${PATH}#list`,
      name: "Projects by Moshe Malka",
      numberOfItems: LEDGER.length,
      itemListElement: LEDGER.map((e, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: e.name,
        url: e.url,
      })),
    },
  ],
};

const Arrow = (
  <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" focusable="false" className="c-arrow">
    <path d="M6 14L14 6M8 6h6v6" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

function Status({ status }: { status: LedgerStatus }) {
  return (
    <span className="c-status" data-status={status}>
      {STATUS_LABEL[status]}
    </span>
  );
}

function Row({ entry }: { entry: LedgerEntry }) {
  const path = internalPath(entry.url);
  return (
    <li className="c-ledger__row">
      <div className="c-ledger__main">
        {path ? (
          <Link className="c-ledger__name" href={path}>
            {entry.name}
          </Link>
        ) : (
          <a className="c-ledger__name" href={entry.url} target="_blank" rel="noopener noreferrer">
            {entry.name}
            {Arrow}
          </a>
        )}
        <p className="c-ledger__what">{entry.what}</p>
        {entry.note ? <p className="c-ledger__note">{entry.note}</p> : null}
      </div>
      <div className="c-ledger__side">
        <Status status={entry.status} />
        <span className="c-ledger__addr">{addressOf(entry.url)}</span>
      </div>
    </li>
  );
}

type Props = { year: number };

export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { year: new Date().getFullYear() },
});

/**
 * /projects: the ledger. Everything with a public address, in the state it is
 * in, including what is unfinished or no longer maintained. Copy and statuses
 * live in lib/ledger.ts; npm counts in data/npm-downloads.json.
 */
export default function ProjectsPage({ year }: Props) {
  const total = LEDGER.length + PACKAGES.length;
  const tally = statusTally();

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={`${SITE_URL}${PATH}`} />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
        <meta name="author" content="Moshe Malka" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Moshe Malka" />
        <meta property="og:url" content={`${SITE_URL}${PATH}`} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={OG_ALT} />
        <meta property="og:locale" content="en_US" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={TITLE} />
        <meta name="twitter:description" content={DESCRIPTION} />
        <meta name="twitter:image" content={`${SITE_URL}/og-image.jpg`} />
        <meta name="twitter:image:alt" content={OG_ALT} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
      </Head>

      <main className="c-page">
        <Leave path={PATH} />
        <div className="c-nowpage__head">
          <h1 className="c-nowpage__h1">Projects</h1>
          <p className="c-nowpage__lede">
            Everything I&rsquo;ve made that has a public address, in the state it&rsquo;s in today.
            That includes what is unfinished, what is only a demo, and what I&rsquo;ve stopped
            maintaining. Each status is read from the project&rsquo;s own page, last checked on{" "}
            <time dateTime={LEDGER_CHECKED}>{formatDay(LEDGER_CHECKED)}</time>.
          </p>
          <dl className="c-tally" aria-label="The ledger in numbers">
            <div>
              <dt>Entries</dt>
              <dd>{total}</dd>
            </div>
            {tally.map((t) => (
              <div key={t.status}>
                <dt>
                  <Status status={t.status} />
                </dt>
                <dd>{t.count}</dd>
              </div>
            ))}
            <div>
              <dt>npm packages</dt>
              <dd>{PACKAGES.length}</dd>
            </div>
          </dl>
        </div>

        {LEDGER_SECTIONS.filter((s) => s.id !== "site").map((section) => {
          const rows = entriesIn(section.id);
          return (
            <section key={section.id} className="c-section c-ledger" aria-labelledby={`${section.id}-h`}>
              <div className="c-sechead">
                <h2 id={`${section.id}-h`} className="c-h2">
                  {section.title}
                </h2>
                <p className="c-secmeta">{rows.length} entries</p>
              </div>
              <p className="c-lede">{section.intro}</p>
              <ul className="c-ledger__rows">
                {rows.map((e) => (
                  <Row key={e.url} entry={e} />
                ))}
              </ul>
            </section>
          );
        })}

        <section className="c-section c-ledger" aria-labelledby="npm-h">
          <div className="c-sechead">
            <h2 id="npm-h" className="c-h2">
              Open source
            </h2>
            <p className="c-secmeta">
              {PACKAGES.length} packages · {fmt(NPM_TOTAL)} downloads in a month
            </p>
          </div>
          <p className="c-lede">
            Every package I maintain on npm, with its downloads from{" "}
            <time dateTime={NPM.start}>{formatDay(NPM.start)}</time> to{" "}
            <time dateTime={NPM.end}>{formatDay(NPM.end)}</time>, as npm reports them. npm counts
            every install, including mirrors and build servers, so treat the {QUIET_COUNT} packages
            under {QUIET} as close to unused. One package accounts for{" "}
            {Math.round((PACKAGES[0].downloads / NPM_TOTAL) * 100)}% of the total.
          </p>
          <ul className="c-ledger__rows c-ledger__rows--npm">
            {PACKAGES.map((p) => (
              <li key={p.name} className="c-ledger__row">
                <div className="c-ledger__main">
                  <a
                    className="c-ledger__name c-ledger__name--mono"
                    href={`https://www.npmjs.com/package/${p.name}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {p.name}
                    {Arrow}
                  </a>
                  <p className="c-ledger__what">{p.desc}</p>
                </div>
                <div className="c-ledger__side">
                  <span className="c-ledger__count">
                    {fmt(p.downloads)}
                    <span className="c-ledger__unit"> downloads</span>
                  </span>
                  <span className="c-ledger__addr">{p.group}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="c-section c-ledger" aria-labelledby="site-h">
          <div className="c-sechead">
            <h2 id="site-h" className="c-h2">
              On this site
            </h2>
            <p className="c-secmeta">{entriesIn("site").length} entries</p>
          </div>
          <ul className="c-ledger__rows">
            {entriesIn("site").map((e) => (
              <Row key={e.url} entry={e} />
            ))}
          </ul>
        </section>

        <Thread />

        <section className="c-section c-ledger__missing" aria-labelledby="missing-h">
          <h2 id="missing-h" className="c-h2">
            What isn&rsquo;t here
          </h2>
          <p>
            Work I did for employers is on the <Link href="/work">work page</Link>, not here. And
            this list only holds what reached a public address: anything I started and never put
            online is missing from it.
          </p>
          <p>
            If a status here is wrong, tell me: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
          </p>
        </section>

        <SiteFoot year={year} />
      </main>
    </>
  );
}
