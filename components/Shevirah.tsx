import { Icon, SHEVIRAH } from "@/components/site/parts";

/* ── Shevirah ──────────────────────────────────────────────────────── */

// Screenshots from the live site (2026-11-13): each work with one light pinned
// and its joins drawn; the text page with its artwork engaged (hover state).
const SHEVIRAH_SHOTS = [
  {
    src: "four-shells",
    path: "klippot",
    title: "The Four Shells",
    caption: "The 288 sparks, held in four shells",
    alt: "The Four Shells: sparks in arcs inside concentric shells around the kernel, one spark pinned and its joins drawn and labelled.",
  },
  {
    src: "ten-sefirot",
    path: "tree-of-life",
    title: "The Ten Sefirot",
    caption: "Ten sefirot, Da\u2019at and twenty-two letters",
    alt: "The Ten Sefirot: the upper tree from Keter to Tiferet, Da\u2019at drawn as a ring and the letters on its paths, with Keter pinned and its joins drawn.",
  },
  {
    src: "taryag",
    path: "mitzvot",
    title: "Taryag: The 613",
    caption: "248 limbs and 365 days",
    alt: "Taryag: the 613 commandments as points, 248 in an inner disc and 365 in a ring around it, with the first commandment held at the centre.",
  },
  {
    src: "gates",
    path: "gates",
    title: "The 231 Gates",
    caption: "Every pair of letters, on the wheel",
    alt: "The 231 Gates: Hebrew letters around a wheel with a gate at the middle of every chord, the gate alef-dalet pinned and the gates through alef and through dalet fanned out.",
  },
  {
    src: "sefat-emet",
    path: "sefat-emet/zion-in-every-thing",
    title: "Sefat Emet",
    caption: "Zion in Every Thing",
    alt: "A Sefat Emet teaching, Zion in Every Thing: the reading bar and paraphrased text beside scattered shapes whose points of light are joined by fine lines.",
  },
] as const;

function Shot({ src, alt, w = 1600, h = 1000 }: { src: string; alt: string; w?: number; h?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/shevirah/${src}.webp`}
      srcSet={`/shevirah/${src}-800.webp 800w, /shevirah/${src}.webp ${w}w`}
      sizes="(max-width: 960px) 100vw, 640px"
      alt={alt}
      width={w}
      height={h}
      loading="lazy"
      decoding="async"
    />
  );
}

export function Shevirah() {
  return (
    <section className="c-section" id="shevirah" aria-labelledby="shevirah-h">
      <div className="c-sechead">
        <h2 id="shevirah-h" className="c-h2">
          Shevirah
        </h2>
        <p className="c-secmeta">33 pieces · 463 teachings, each with its own artwork</p>
      </div>
      <p className="c-lede">
        An interactive web series on Kabbalah, named for the breaking of the vessels. Eleven works,
        from The Four Shells and The Ten Sefirot to Taryag and the 231 Gates, and twenty-two texts
        from Sefer Yetzirah to Baal HaSulam, read teaching by teaching.
      </p>
      <figure className="c-panel c-feature c-showcase">
        <div className="c-feature__copy">
          <p className="c-feature__name">How it&rsquo;s built</p>
          <ul className="c-studio__work c-showcase__notes">
            <li>
              <span className="c-studio__client">Next.js 16 and React 19, on Vercel</span>
              <span className="c-studio__what">
                Every page prerendered. No CSS framework and no UI library: hand-written CSS,
                inline SVG and canvas.
              </span>
            </li>
            <li>
              <span className="c-studio__client">Eleven works, one canvas each</span>
              <span className="c-studio__what">
                Pin a light and its joins are drawn, to walk by pointer or keyboard. A Sod row acts
                out teachings from the sources; an accessible list holds it all.
              </span>
            </li>
            <li>
              <span className="c-studio__client">Twenty-two texts, reading first</span>
              <span className="c-studio__what">
                Each teaching has its own animated SVG. A sticky bar keeps your place; progress
                stays in your browser.
              </span>
            </li>
            <li>
              <span className="c-studio__client">Paraphrased from Sefaria</span>
              <span className="c-studio__what">
                Each text credits the edition and license it was read from. Every Hebrew term
                links to its page on Gamatria.
              </span>
            </li>
          </ul>
          <a className="c-btn c-btn--secondary" href={SHEVIRAH} target="_blank" rel="noopener noreferrer">
            Visit Shevirah {Icon.arrow}
          </a>
        </div>
        <a className="c-showcase__hero" href={SHEVIRAH} target="_blank" rel="noopener noreferrer">
          <Shot
            src="hub"
            w={1400}
            h={1306}
            alt="The Shevirah hub\u2019s works grid: the first six of its eleven works as tiles, from The Four Shells and The Ten Sefirot to The Forty-Nine, each with its Hebrew name, emblem and one line on what it holds. The shelf of twenty-two texts follows below, out of frame."
          />
        </a>
      </figure>
      <ul className="c-gallery" aria-label="Pages from Shevirah">
        {SHEVIRAH_SHOTS.map((s) => (
          <li key={s.src}>
            <a className="c-gallery__item" href={`${SHEVIRAH}${s.path}`} target="_blank" rel="noopener noreferrer">
              <span className="c-gallery__frame">
                <Shot src={s.src} alt={s.alt} />
              </span>
              <span className="c-gallery__title">
                {s.title} {Icon.arrow}
              </span>
              <span className="c-gallery__caption">{s.caption}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
