import type { GetStaticProps } from "next";
import Link from "next/link";
import { Page } from "@/components/site/Page";
import { SITE_URL } from "@/components/site/parts";
import places from "@/data/places.json";
import { MISSED, UNPICTURED } from "@/lib/life";

type Props = { year: number };

export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { year: new Date().getFullYear() },
});

/** Photos go in two columns; each goes to the shorter one, so the order still reads across. */
const columns = places.reduce<{ height: number; items: ((typeof places)[number] & { n: number })[] }[]>(
  (cols, p, n) => {
    const c = cols[0].height <= cols[1].height ? cols[0] : cols[1];
    c.items.push({ ...p, n });
    c.height += p.h / p.w + 0.16;
    return cols;
  },
  [
    { height: 0, items: [] },
    { height: 0, items: [] },
  ],
);

export default function PlacesPage({ year }: Props) {
  return (
    <Page
      path="/places"
      name="Places"
      title="Places: Photographs From Moshe Malka's Travels"
      description={`Where Moshe Malka has been, in his own photographs: ${places.slice(0, 5).map((p) => p.place).join(", ")} and ${places.length - 5} more.`}
      lede="I’m built for desert and sand and palm trees and beach. I live in New York. I took all of these."
      year={year}
      type="CollectionPage"
      extra={[
        {
          "@type": "ImageGallery",
          "@id": `${SITE_URL}/places#gallery`,
          name: "Photographs from Moshe Malka's travels",
          image: places.map((p) => ({
            "@type": "ImageObject",
            contentUrl: `${SITE_URL}/places/${p.slug}.webp`,
            name: `${p.place}: ${p.what}`,
            description: p.alt,
            width: p.w,
            height: p.h,
            creator: { "@id": `${SITE_URL}/#person` },
            creditText: "Moshe Malka",
            copyrightNotice: "© Moshe Malka",
            license: `${SITE_URL}/places#license`,
            acquireLicensePage: `${SITE_URL}/contact`,
          })),
        },
      ]}
    >
      <div className="c-places">
        {columns.map((c, i) => (
          <ul key={i}>
            {c.items.map((p) => (
              <li key={p.slug}>
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/places/${p.slug}.webp`}
                    srcSet={`/places/${p.slug}-640.webp ${p.small}w, /places/${p.slug}.webp ${p.w}w`}
                    sizes="(max-width: 899px) 46vw, 340px"
                    alt={p.alt}
                    width={p.w}
                    height={p.h}
                    loading="lazy"
                    fetchPriority="low"
                    decoding="async"
                  />
                  <figcaption>
                    <span className="c-places__name">{p.place}</span>
                    <span className="c-places__what">
                      {p.what}, {p.year}
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <p className="c-places__rest">
        Also been to {UNPICTURED.join(" and ")}. Planned and missed: {MISSED.join(", ")}.
      </p>
      <p className="c-places__rest" id="license">
        All photographs © Moshe Malka. To use one, <Link href="/contact">ask me first</Link>.
      </p>
    </Page>
  );
}
