// Writes public/sitemap.xml at build time (runs before `next build`).
//
// The site has ten indexable pages; everything else is the 404 or /api/*.
// Each page's <lastmod> is the date of the newest commit touching the files
// that render it, so it moves only when the page actually changes. Falls back
// to today when git history isn't available.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SITE = "https://moshemalka.com";

const PAGES = [
  {
    path: "/",
    priority: "1.0",
    sources: ["pages/index.tsx", "lib/house.ts", "components/home/House.tsx", "components/home/scene.ts", "components/watch/scene.ts", "styles/theme.css"],
  },
  {
    path: "/work",
    priority: "0.8",
    sources: ["pages/work.tsx", "components/WorkSections.tsx", "lib/portfolio.ts"],
  },
  {
    path: "/music",
    priority: "0.4",
    sources: ["pages/music.tsx", "components/LiveStats.tsx"],
  },
  {
    path: "/books",
    priority: "0.5",
    sources: ["pages/books.tsx", "data/library.json"],
  },
  {
    path: "/places",
    priority: "0.6",
    sources: ["pages/places.tsx", "data/places.json"],
  },
  {
    path: "/life",
    priority: "0.6",
    sources: ["pages/life.tsx", "lib/life.ts"],
  },
  {
    path: "/now",
    priority: "0.3",
    sources: ["pages/now.tsx", "components/LiveStats.tsx", "components/Insights.tsx"],
  },
  {
    path: "/contact",
    priority: "0.7",
    sources: ["pages/contact.tsx", "components/Contact.tsx"],
  },
  {
    path: "/projects",
    priority: "0.6",
    sources: ["pages/projects.tsx", "lib/ledger.ts", "data/npm-downloads.json"],
  },
  {
    path: "/study",
    priority: "0.5",
    sources: ["pages/study", "data/shelf.json", "data/library.json"],
  },
];

const root = fileURLToPath(new URL("..", import.meta.url));

const git = (...args) => execFileSync("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();

function lastmod(sources) {
  try {
    const iso = git("log", "-1", "--format=%cI", "--", ...sources);
    if (iso) return iso.slice(0, 10);
  } catch {
    // No git (or no history): use the build date.
  }
  return new Date().toISOString().slice(0, 10);
}

const urls = PAGES.map(
  (p) => `  <url>
    <loc>${SITE}${p.path}</loc>
    <lastmod>${lastmod(p.sources)}</lastmod>
    <priority>${p.priority}</priority>
  </url>`,
).join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

writeFileSync(new URL("../public/sitemap.xml", import.meta.url), xml);
console.log(`sitemap.xml: ${PAGES.length} URLs`);

// The homepage's structured data says when it was first published and last
// changed (pages/index.tsx). A host may build from a shallow clone, where git
// has forgotten the first commit, so that date is kept in the repo and
// rewritten only when the full history is here to read it from.
const DATES = new URL("../data/home-dates.json", import.meta.url);
try {
  if (git("rev-parse", "--is-shallow-repository") === "false") {
    const created = git("log", "--diff-filter=A", "--format=%cI", "--", "pages/index.tsx").split("\n").pop();
    const was = JSON.parse(readFileSync(DATES, "utf8"));
    if (created && created !== was.created) writeFileSync(DATES, JSON.stringify({ created }) + "\n");
  }
} catch {
  // No git: the date already in the repo stands.
}
