import type { GetStaticProps } from "next";
import Link from "next/link";
import { Page } from "@/components/site/Page";
import { Icon } from "@/components/site/parts";
import { LIFE } from "@/lib/life";
import { useHash } from "@/lib/useHash";

type Props = { year: number };

export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { year: new Date().getFullYear() },
});

const section = (id: string) => {
  const s = LIFE.find((x) => x.id === id);
  if (!s) throw new Error(`lib/life.ts has no section ${id}`);
  return s;
};

/** What the suit stand in the bedroom stands for, in his words: part of Things. */
const WARDROBE = "a wardrobe that has lately turned Italian";

function Part({ id }: { id: string }) {
  const s = section(id);
  const hash = useHash();
  const wardrobe = id === "things" && hash === "#wardrobe";
  return (
    <section id={id} aria-labelledby={`${id}-h`} data-asked={wardrobe || hash === `#${id}` || undefined}>
      {id === "things" ? <span id="wardrobe" className="c-life__here" /> : null}
      <h2 id={`${id}-h`} className="c-h2">
        {s.title}
      </h2>
      <div className="c-life__text">
        {s.paragraphs.map((p) => {
          const [before, after] = wardrobe ? p.split(WARDROBE) : [];
          return (
            <p key={p}>
              {after === undefined ? p : <>{before}<mark>{WARDROBE}</mark>{after}</>}
            </p>
          );
        })}
      </div>
    </section>
  );
}

export default function LifePage({ year }: Props) {
  return (
    <Page
      path="/life"
      name="Life"
      title="Life: Moshe Malka Away From the Keyboard"
      description="Who Moshe Malka is outside work: a Moroccan, Persian, Syrian and Iraqi family, faith, home, chess and a watch."
      lede="The parts that don’t go on a résumé."
      year={year}
    >
      <div className="c-life">
        <Part id="roots" />
        <Part id="faith" />
        <Part id="home" />
        <Part id="things" />
      </div>
      <Link className="c-textlink" href="/places">
        Where I’ve been, in photos {Icon.arrow}
      </Link>
      <figure className="c-life__quote">
        <blockquote>
          <p>I rather be rejected for who I think I am than who I projected to be.</p>
        </blockquote>
      </figure>
    </Page>
  );
}
