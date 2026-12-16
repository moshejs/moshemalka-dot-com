import type { GetStaticProps } from "next";
import { Page } from "@/components/site/Page";
import { LIFE, MISSED, PLACES } from "@/lib/life";

type Props = { year: number };

export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { year: new Date().getFullYear() },
});

const section = (id: string) => {
  const s = LIFE.find((x) => x.id === id);
  if (!s) throw new Error(`lib/life.ts has no section ${id}`);
  return s;
};

function Prose({ id, children }: { id: string; children?: React.ReactNode }) {
  const s = section(id);
  return (
    <>
      <h2 id={`${id}-h`} className="c-h2">
        {s.title}
      </h2>
      <div className="c-life__text">
        {s.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {children}
      </div>
    </>
  );
}

export default function LifePage({ year }: Props) {
  return (
    <Page
      path="/life"
      name="Life"
      title="Life: Moshe Malka Away From the Keyboard"
      description="Who Moshe Malka is outside work: a Moroccan, Persian, Syrian and Iraqi family, faith, home, chess, a watch, and the places he has been."
      lede="The parts that don’t go on a résumé."
      year={year}
    >
      <div className="c-life">
        <section id="roots" aria-labelledby="roots-h">
          <Prose id="roots" />
        </section>
        <section id="faith" aria-labelledby="faith-h">
          <Prose id="faith" />
        </section>
        <section id="home" aria-labelledby="home-h">
          <Prose id="home" />
        </section>
        <section id="things" aria-labelledby="things-h">
          <Prose id="things" />
        </section>
        <section id="places" aria-labelledby="places-h">
          <Prose id="places">
            <ul className="c-chips" aria-label="Places I’ve been">
              {PLACES.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p className="c-life__missed">Planned and missed: {MISSED.join(", ")}.</p>
          </Prose>
        </section>
      </div>
      <figure className="c-life__quote">
        <blockquote>
          <p>I rather be rejected for who I think I am than who I projected to be.</p>
        </blockquote>
      </figure>
    </Page>
  );
}
