/**
 * The project ledger (/projects): everything of mine with a public address,
 * and the state it is in. Framework-free, like lib/portfolio.ts, so it can be
 * unit-tested in plain Node.
 *
 * Rules for every entry, checked by lib/ledger.test.ts:
 * - It is listed on a public page of mine: https://www.quentin.software/work,
 *   https://www.quentin.software/lab, or this site. Nothing private goes here.
 * - `what` is one plain line. `status` and `note` say only what the project's
 *   own page (`source`) said on LEDGER_CHECKED. No user counts, no revenue,
 *   no figure the source doesn't state.
 * - Projects that never reached a public URL are not listed, and the page
 *   says so.
 *
 * npm packages are not repeated here: the page builds those rows from
 * OSS_PACKAGES (lib/portfolio.ts) and data/npm-downloads.json.
 */

/** The day every `source` below was last read and every `url` answered. */
export const LEDGER_CHECKED = "2026-12-13";

export type LedgerStatus = "live" | "demo" | "building" | "unmaintained";

/** Shown next to each row; order is the order of the tally on the page. */
export const STATUS_LABEL: Record<LedgerStatus, string> = {
  live: "Live",
  demo: "Demo",
  building: "In progress",
  unmaintained: "Not maintained",
};

export type LedgerSectionId = "products" | "clients" | "experiments" | "site";

export type LedgerEntry = {
  name: string;
  /** Where it lives. */
  url: string;
  section: LedgerSectionId;
  /** One line: what it is. */
  what: string;
  status: LedgerStatus;
  /** The honest detail behind the status, when there is one. */
  note?: string;
  /** The public page the status was read from. */
  source: string;
};

export type LedgerSection = {
  id: LedgerSectionId;
  title: string;
  /** One or two sentences under the heading. */
  intro: string;
};

const WORK = "https://www.quentin.software/work";
const LAB = "https://www.quentin.software/lab";

export const LEDGER_SECTIONS: readonly LedgerSection[] = [
  {
    id: "products",
    title: "Products I run",
    intro:
      "Things I started on my own and still look after. Most are free; one has a paid plan that is open.",
  },
  {
    id: "clients",
    title: "Client builds",
    intro: "Commissions through Quentin.Code. Each one belongs to the client and is live at their address.",
  },
  {
    id: "experiments",
    title: "Experiments",
    intro:
      "Small pieces, each built to understand one idea. They are finished and still online, but I no longer maintain them, so each stays as it was made.",
  },
  {
    id: "site",
    title: "On this site",
    intro: "The other pages here.",
  },
];

export const LEDGER: readonly LedgerEntry[] = [
  /* ── Products I run ─────────────────────────────────────── */
  {
    name: "Gamatria",
    url: "https://www.gamatria.app/",
    section: "products",
    what: "A search engine for Hebrew gematria: a word's value under 17 methods, and every word that shares it.",
    status: "live",
    source: WORK,
  },
  {
    name: "Hebrabic",
    url: "https://hebrabic.com/",
    section: "products",
    what: "Arabic for Hebrew speakers and Hebrew for Arabic speakers, taught through shared roots.",
    status: "live",
    note: "The core lessons are free with no account. This is the one product with a paid plan open.",
    source: "https://hebrabic.com/pricing",
  },
  {
    name: "Cognata",
    url: "https://www.cognata.app/",
    section: "products",
    what: "Six Romance languages and English, each learned through the one you already speak.",
    status: "live",
    note: "Free for everyone for now. Paid plans aren't open yet.",
    source: "https://www.cognata.app/pricing",
  },
  {
    name: "Ojalá",
    url: "https://www.ojala.uno/",
    section: "products",
    what: "Arabic taught through the Spanish words that came from al-Andalus, and Spanish taught back.",
    status: "live",
    note: "Free for everyone for now.",
    source: "https://www.cognata.app/pricing",
  },
  {
    name: "Lexodus",
    url: "https://lexodus.quentin.software/",
    section: "products",
    what: "An animated atlas that traces a word's journey across the map, hop by hop.",
    status: "live",
    note: "Free to explore. Paid plans are announced, but nothing can be bought yet.",
    source: "https://lexodus.quentin.software/pricing",
  },
  {
    name: "Medical Companions",
    url: "https://www.medcompanions.org/",
    section: "products",
    what: "Animated guides to how 17 conditions work, with every claim linked to its source.",
    status: "live",
    note: "Free. Educational summaries of published research, not medical advice.",
    source: "https://www.medcompanions.org/",
  },
  {
    name: "Retake",
    url: "https://retake.quentin.software/",
    section: "products",
    what: "A workbench for getting one hard text message right, with every draft kept as a tracked change.",
    status: "demo",
    note: "The public copy runs on made-up examples with no AI. The rewriting only works if you add your own API key.",
    source: "https://retake.quentin.software/",
  },
  {
    name: "Told in Passing",
    url: "https://told-in-passing.quentin.software/",
    section: "products",
    what: "Two short stories, each in a reader built around it.",
    status: "live",
    note: "No account, nothing to sign up for.",
    source: "https://told-in-passing.quentin.software/",
  },
  {
    name: "Bookstore",
    url: "https://www.quentin.software/blog/anki-bookstore",
    section: "products",
    what: "An Anki add-on where your flashcard reviews build a bookshop.",
    status: "live",
    note: "A free download for the Anki desktop app.",
    source: "https://www.quentin.software/blog/anki-bookstore",
  },
  {
    name: "Shevirah",
    url: "https://kelipot.quentin.software/",
    section: "products",
    what: "An interactive web series on Kabbalah: works drawn on canvas, and classic texts read teaching by teaching.",
    status: "live",
    source: "https://kelipot.quentin.software/",
  },
  {
    name: "Two Libertines",
    url: "https://casanova.quentin.software/",
    section: "products",
    what: "Casanova and Don Juan as two sites that play their man instead of describing him.",
    status: "live",
    source: "https://casanova.quentin.software/",
  },
  {
    name: "Under the Sycamore",
    url: "https://under-the-sycamore.quentin.software/",
    section: "products",
    what: "A third-person journey in the browser, after The Alchemist.",
    status: "building",
    note: "Only the first place, Andalusia, is walkable. The rest of the road to the pyramids isn't built.",
    source: "https://under-the-sycamore.quentin.software/site/",
  },
  {
    name: "One Hundred Lines",
    url: "https://moshejs.github.io/one-hundred-lines/",
    section: "products",
    what: "A hundred one-line drawings made by artist agents and scored by a panel of three agent judges.",
    status: "live",
    source: "https://moshejs.github.io/one-hundred-lines/",
  },

  /* ── Client builds ──────────────────────────────────────── */
  {
    name: "The Digital Decretals",
    url: "https://digital-decretals.com/",
    section: "clients",
    what: "A searchable web edition of a 13th-century law code, built for a professor of medieval history.",
    status: "live",
    source: WORK,
  },
  {
    name: "Qualis Eram Design",
    url: "https://qualiseramdesign.com/",
    section: "clients",
    what: "A portfolio for a fine-furniture workshop in English, Hebrew and Latin.",
    status: "live",
    source: WORK,
  },
  {
    name: "VentPro NYC",
    url: "https://ventpro.nyc/",
    section: "clients",
    what: "A marketing site that grew into booking, deposits and rescheduling for a field-service company.",
    status: "live",
    source: WORK,
  },
  {
    name: "Collectr",
    url: "https://collectr.live/",
    section: "clients",
    what: "A new limited art edition from an independent illustrator every month.",
    status: "live",
    note: "I co-own this one and lead its frontend and marketing.",
    source: WORK,
  },
  {
    name: "Killer GF Gallery",
    url: "https://killergf.com/gallery",
    section: "clients",
    what: "A trait browser for a collection of 7,777 portraits.",
    status: "live",
    note: "Built in 2023.",
    source: WORK,
  },
  {
    name: "Spray Tanning by Rosie",
    url: "https://spraytanningbyrosie.com/",
    section: "clients",
    what: "A local-business site with no forms: tap to call, tap to text, prices on the page.",
    status: "live",
    source: WORK,
  },

  /* ── Experiments ────────────────────────────────────────── */
  {
    name: "Anatomy of a QR code",
    url: "https://moshejs.github.io/qr-code-anatomy/",
    section: "experiments",
    what: "A QR encoder and error-correcting decoder, written from scratch, that you can build and break.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "Why is my regex slow?",
    url: "https://moshejs.github.io/regex-backtracking/",
    section: "experiments",
    what: "A hand-written regex engine that shows catastrophic backtracking as it happens.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "A garden of reaction–diffusion",
    url: "https://moshejs.github.io/reaction-diffusion/",
    section: "experiments",
    what: "Two make-believe chemicals and one rule, growing spots, stripes and mazes on the GPU.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "Digital Instruments",
    url: "https://digital-instruments.quentin.software/",
    section: "experiments",
    what: "Six instruments synthesized note by note in the browser, with songs to learn.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "Subtractive synth",
    url: "https://digital-instruments.quentin.software/subtractive-synth/",
    section: "experiments",
    what: "A playable synth that draws its sound on an oscilloscope and a spectrum.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "Desert Market",
    url: "https://arab-stock.quentin.software/",
    section: "experiments",
    what: "Any stock replayed as a desert: the price builds the dunes and a caravan walks the chart.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "Merge Quest",
    url: "https://merge-quest.quentin.software/",
    section: "experiments",
    what: "A browser game about the job of a software engineer, played as one sprint of tickets.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "Bugs & Cells",
    url: "https://bugs-and-cells.quentin.software/",
    section: "experiments",
    what: "A microbiology and pathology study guide where every diagram is one you can touch.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "The Writing on the Wall",
    url: "https://writing-on-the-wall.quentin.software/",
    section: "experiments",
    what: "A museum you walk through in 3D, calmly labelling every warning it has chosen to ignore.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "The Website That Goes Wrong",
    url: "https://all-goes-wrong-rightfully.quentin.software/",
    section: "experiments",
    what: "A product launch staged as live theatre, where you call the cues and each one goes wrong.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "Call Me Irresponsible",
    url: "https://irresponsible.quentin.software/",
    section: "experiments",
    what: "Kinetic typography after the 1962 song, scored by an orchestra synthesized in the browser.",
    status: "unmaintained",
    source: LAB,
  },
  {
    name: "Move-in Manifest",
    url: "https://move-in-checklist.quentin.software/",
    section: "experiments",
    what: "A first-apartment checklist built from eight questions.",
    status: "unmaintained",
    source: LAB,
  },

  /* ── On this site ───────────────────────────────────────── */
  {
    name: "The Name Moshe",
    url: "https://name.moshemalka.com/",
    section: "site",
    what: "An investigation into where the name Moshe comes from: the verse, the theories, the manuscripts.",
    status: "live",
    source: "https://name.moshemalka.com/",
  },
  {
    name: "Library",
    url: "https://moshemalka.com/study",
    section: "site",
    what: "The bookcase in this site's 3D living room: the books I've read, to take down and look at.",
    status: "live",
    source: "https://moshemalka.com/study",
  },
  {
    name: "Now",
    url: "https://moshemalka.com/now",
    section: "site",
    what: "What I'm listening to, live, and a year of weekly averages from my Oura ring.",
    status: "live",
    source: "https://moshemalka.com/now",
  },
];

export function entriesIn(section: LedgerSectionId): LedgerEntry[] {
  return LEDGER.filter((e) => e.section === section);
}

/** How many entries carry each status, in STATUS_LABEL order, zeroes dropped. */
export function statusTally(
  entries: readonly LedgerEntry[] = LEDGER,
): { status: LedgerStatus; label: string; count: number }[] {
  return (Object.keys(STATUS_LABEL) as LedgerStatus[])
    .map((status) => ({
      status,
      label: STATUS_LABEL[status],
      count: entries.filter((e) => e.status === status).length,
    }))
    .filter((t) => t.count > 0);
}

/** The host plus any path, for showing where a link goes. */
export function addressOf(url: string): string {
  const u = new URL(url);
  return u.host.replace(/^www\./, "") + u.pathname.replace(/\/$/, "");
}

/* ── npm downloads (data/npm-downloads.json) ──────────────── */

export type NpmDownloads = {
  /** First and last day counted, as npm reports them. */
  start: string;
  end: string;
  /** Package name → downloads in that period. */
  packages: Record<string, number>;
};

/** "2026-12-13" → "13 December 2026". */
export function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const month = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ][m - 1];
  return `${d} ${month} ${y}`;
}
