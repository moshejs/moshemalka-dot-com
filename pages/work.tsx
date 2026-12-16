import Link from "next/link";
import type { GetStaticProps } from "next";
import { About, OpenSource, Work } from "@/components/WorkSections";
import { Contact } from "@/components/Contact";
import { Studio } from "@/components/Studio";
import { Page } from "@/components/site/Page";
import { Icon } from "@/components/site/parts";

type Props = { asOf: number };

// Freeze "now" at build time so server and client render the same tenures.
export const getStaticProps: GetStaticProps<Props> = async () => ({ props: { asOf: Date.now() } });

export default function WorkPage({ asOf }: Props) {
  return (
    <Page
      path="/work"
      name="Work"
      title="Work: Moshe Malka's Career and Open Source"
      description="Moshe Malka's career: Goldman Sachs, Quentin.Code, Peloton, Industrious and ICE Bonds, what he shipped at each, and his open-source TypeScript packages."
      lede="Bond desks, bikes, portfolios and a studio of my own. Open a role to see what I shipped there."
      year={new Date(asOf).getFullYear()}
    >
      <Work asOf={asOf} />
      {/* The three earlier builds carry no company names: they were taken off
          the experience list on 2026-11-11 (owner decision). */}
      <section className="c-section c-thread" aria-labelledby="before-h">
        <h2 id="before-h" className="c-h2">
          Before that list
        </h2>
        <p>
          In the two years before it I led three builds: a car-leasing configurator, a
          high&#8209;frequency arbitrage system where orders filled in 26&nbsp;milliseconds, and a
          warranty-claims platform.
        </p>
      </section>
      <OpenSource />
      <Link className="c-textlink" href="/projects">
        Everything else I&rsquo;ve built, with its real status {Icon.arrow}
      </Link>
      <About asOf={asOf} />
      <Studio />
      <Contact />
    </Page>
  );
}
