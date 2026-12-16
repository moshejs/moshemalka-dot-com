import type { ReactNode } from "react";
import Head from "next/head";
import Link from "next/link";
import { ROOMS, VIEWS, viewFor } from "@/lib/house";
import { EMAIL, Icon, SITE_URL } from "./parts";

/** Every page but home and the 3D study, in the order the footer lists them. */
export const PAGES = [
  { href: "/work", label: "Work" },
  { href: "/projects", label: "Projects" },
  { href: "/music", label: "Music" },
  { href: "/books", label: "Books" },
  { href: "/kabbalah", label: "Kabbalah" },
  { href: "/life", label: "Life" },
  { href: "/now", label: "Now" },
] as const;

export type PagePath = (typeof PAGES)[number]["href"];

/** The way back to the room you were standing in. */
export function Leave({ path }: { path: PagePath }) {
  const room = ROOMS.find((r) => r.id === VIEWS[viewFor(path, "") ?? "living"].room)!;
  return (
    <Link className="c-leave" href={room.href}>
      {Icon.back} Back to the {room.name.toLowerCase()}
    </Link>
  );
}

const OG_ALT = "Moshe Malka: a living room in the evening, with a chessboard, a wall of books and a city past the balcony";

/** Head tags and JSON-LD for a page below home. The @ids match the homepage's
    graph, so every page describes one Person. */
function PageHead({
  path,
  name,
  title,
  description,
  type,
  extra,
}: {
  path: PagePath;
  name: string;
  title: string;
  description: string;
  type: string;
  extra?: object[];
}) {
  const url = `${SITE_URL}${path}`;
  const graph = {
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
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name, item: url },
        ],
      },
      {
        "@type": type,
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        about: { "@id": `${SITE_URL}/#person` },
        author: { "@id": `${SITE_URL}/#person` },
        inLanguage: "en",
      },
      ...(extra ?? []),
    ],
  };
  return (
    <Head>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
      <meta name="author" content="Moshe Malka" />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Moshe Malka" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={OG_ALT} />
      <meta property="og:locale" content="en_US" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={`${SITE_URL}/og-image.jpg`} />
      <meta name="twitter:image:alt" content={OG_ALT} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
    </Head>
  );
}

export function SiteFoot({ year }: { year: number }) {
  return (
    <footer className="c-foot c-nowpage__foot">
      <p>© {year} Moshe Malka · New York City</p>
      <ul className="c-links" aria-label="All pages">
        <li>
          <Link href="/">Home</Link>
        </li>
        {PAGES.map((p) => (
          <li key={p.href}>
            <Link href={p.href}>{p.label}</Link>
          </li>
        ))}
        <li>
          <a href={`mailto:${EMAIL}`}>Email me</a>
        </li>
      </ul>
    </footer>
  );
}

/** The panel every page opens in: the way back, one h1 with its lede, content, footer. */
export function Page({
  path,
  name,
  title,
  description,
  lede,
  year,
  type = "WebPage",
  extra,
  children,
}: {
  path: PagePath;
  name: string;
  title: string;
  description: string;
  lede: ReactNode;
  year: number;
  type?: string;
  extra?: object[];
  children: ReactNode;
}) {
  return (
    <>
      <PageHead path={path} name={name} title={title} description={description} type={type} extra={extra} />
      <main className="c-page">
        <Leave path={path} />
        <div className="c-nowpage__head">
          <h1 className="c-nowpage__h1">{name}</h1>
          <p className="c-nowpage__lede">{lede}</p>
        </div>
        {children}
        <SiteFoot year={year} />
      </main>
    </>
  );
}
