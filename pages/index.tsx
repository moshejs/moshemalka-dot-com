import type { GetStaticProps } from "next";
import Head from "next/head";
import { OSS_PACKAGES } from "@/lib/portfolio";
import { SHEVIRAH, SITE_URL, STUDIO_NAME } from "@/components/site/parts";

/**
 * Moshe Malka as a home (owner direction, 2026-12-14/15). What you see is the
 * house in components/home, which every page shares; this page is its first
 * room, and only adds the head tags.
 */

// ── SEO ───────────────────────────────────────────────────────────────────
const SEO = {
  title: "Moshe Malka: NYC Software Engineer, Founder of Quentin.Code",
  description:
    "Moshe Malka is a New York City software engineer, writing software since 2008, and founder of Quentin.Code. Walk through his work, books, music and travels.",
  ogImage: `${SITE_URL}/og-image.jpg`,
  imageAlt: "Moshe Malka: a living room in the evening, with a chessboard, a wall of books and a city past the balcony",
};

// The studio's one display name and its shared entity id. quentin.software
// publishes the same Organization @id and the same Person @id, so the two
// sites describe one person and one studio; keep these words identical there
// (and in public/llms.txt).
const STUDIO_ID = "https://www.quentin.software/#organization";
const PERSON_DESCRIPTION =
  "Moshe Malka is a New York City software engineer, writing software since 2008, and the founder and principal engineer of the software studio Quentin.Code (quentin.software); he publishes open-source TypeScript packages on npm as moshejs.";
const STUDIO_DESCRIPTION =
  "AI-first software studio — product development, automation, and legacy modernization led by Moshe Malka.";

/** When this page was first published and last changed, from git: scripts/sitemap.mjs
    works both out before each build. */
type Dates = { created: string; modified: string | null };

export const getStaticProps: GetStaticProps<Dates> = async () => {
  const { readFile } = await import("fs/promises");
  const { created } = JSON.parse(await readFile("data/home-dates.json", "utf8")) as { created: string };
  // the same date the sitemap gives for "/"; there is no sitemap under `next dev`
  const sitemap = await readFile("public/sitemap.xml", "utf8").catch(() => "");
  const modified = sitemap.match(/<loc>[^<]*\.com\/<\/loc>\s*<lastmod>([^<]+)/)?.[1] ?? null;
  return { props: { created, modified } };
};

// schema.org @graph — establishes "Moshe Malka" as a single entity Google can
// reconcile (Person + WebSite + ProfilePage), with sameAs linking the verified
// social profiles that feed entity/Knowledge-Graph signals for the name query.
const structuredData = ({ created, modified }: Dates) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "Moshe Malka",
      url: `${SITE_URL}/`,
      image: {
        "@type": "ImageObject",
        "@id": `${SITE_URL}/#portrait`,
        url: `${SITE_URL}/moshe.jpg`,
        contentUrl: `${SITE_URL}/moshe.jpg`,
        width: 600,
        height: 797,
        caption: "Moshe Malka",
      },
      jobTitle: "Founder & principal engineer",
      description: PERSON_DESCRIPTION,
      disambiguatingDescription: PERSON_DESCRIPTION,
      email: "hello@moshemalka.com",
      birthPlace: { "@type": "Place", name: "New York City, NY, USA" },
      homeLocation: { "@type": "Place", name: "New York City, NY, USA" },
      nationality: { "@type": "Country", name: "United States" },
      knowsAbout: [
        "Software Engineering",
        "Engineering Leadership",
        "Artificial Intelligence",
        "Team Leadership",
        "Web Development",
        "TypeScript",
        "React",
        "Next.js",
        "Distributed Systems",
        "Fixed Income",
        "Quantitative Finance",
        "Open Source Software",
      ],
      sameAs: [
        "https://www.linkedin.com/in/moshenyc/",
        "https://github.com/moshejs",
        "https://stackoverflow.com/users/7381252/moshe",
        "https://www.npmjs.com/~moshejs",
        "https://www.instagram.com/justmoshemalka/",
      ],
      worksFor: [
        { "@type": "Organization", name: "Goldman Sachs", url: "https://www.goldmansachs.com/" },
        { "@id": STUDIO_ID },
      ],
    },
    {
      "@type": "Organization",
      "@id": STUDIO_ID,
      name: STUDIO_NAME,
      alternateName: ["Quentin Software", "Quentin Code"],
      url: "https://www.quentin.software/",
      logo: "https://www.quentin.software/icons/icon-512.png",
      description: STUDIO_DESCRIPTION,
      founder: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "Moshe Malka",
      // Google prints a site name above each result. It has kept the bare
      // domain so far; these are the fallbacks it may pick from, in order.
      alternateName: ["Moshe Malka, Software Engineer", "moshemalka.com"],
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#person` },
      about: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#webpage`,
      url: `${SITE_URL}/`,
      name: SEO.title,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#person` },
      mainEntity: { "@id": `${SITE_URL}/#person` },
      dateCreated: created,
      ...(modified && { dateModified: modified }),
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${SITE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
      },
      inLanguage: "en",
    },
    {
      "@type": "CreativeWork",
      "@id": `${SHEVIRAH}#work`,
      name: "Shevirah",
      alternateName: "Shevirah — Thirty-three Inquiries",
      url: SHEVIRAH,
      description:
        "An interactive web series on Kabbalah: eleven works, among them The Four Shells, The Ten Sefirot and Taryag, each drawn on one canvas, and twenty-two classic texts read teaching by teaching, each teaching with its own animated artwork.",
      about: "Kabbalah",
      inLanguage: "en",
      author: { "@id": `${SITE_URL}/#person` },
    },
    // One node per npm package — the packages' own npm pages point their
    // homepage/author back here, so claiming authorship on this side closes
    // the loop and ties the library family to the same Person entity.
    ...OSS_PACKAGES.map((p) => ({
      "@type": "SoftwareSourceCode",
      "@id": `https://www.npmjs.com/package/${p.name}`,
      name: p.name,
      description: p.desc,
      url: `https://www.npmjs.com/package/${p.name}`,
      codeRepository: `https://github.com/moshejs/${p.repo ?? p.name}`,
      programmingLanguage: "TypeScript",
      license: "https://opensource.org/license/mit/",
      author: { "@id": `${SITE_URL}/#person` },
    })),
  ],
});

/* ── Page ──────────────────────────────────────────────────────────── */

export default function Home(dates: Dates) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{SEO.title}</title>
        <meta name="description" content={SEO.description} />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <meta name="author" content="Moshe Malka" />

        {/* Open Graph */}
        <meta property="og:type" content="profile" />
        <meta property="og:site_name" content="Moshe Malka" />
        <meta property="og:title" content={SEO.title} />
        <meta property="og:description" content={SEO.description} />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:image" content={SEO.ogImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={SEO.imageAlt} />
        <meta property="og:locale" content="en_US" />
        <meta property="profile:first_name" content="Moshe" />
        <meta property="profile:last_name" content="Malka" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={SEO.title} />
        <meta name="twitter:description" content={SEO.description} />
        <meta name="twitter:image" content={SEO.ogImage} />
        <meta name="twitter:image:alt" content={SEO.imageAlt} />

        {/* Structured data — Person / WebSite / ProfilePage */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(dates)) }}
        />
      </Head>
    </>
  );
}