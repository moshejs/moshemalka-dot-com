import type { GetStaticProps } from "next";
import { CONTACT_LINE } from "@/components/Contact";
import { Page } from "@/components/site/Page";
import { CopyButton, EMAIL, GITHUB, Icon, LINKEDIN, STUDIO, STUDIO_NAME } from "@/components/site/parts";

type Props = { year: number };

export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { year: new Date().getFullYear() },
});

const WAYS = [
  { href: LINKEDIN, name: "LinkedIn", what: "linkedin.com/in/moshenyc" },
  { href: STUDIO, name: STUDIO_NAME, what: "Studio work, at quentin.software" },
  { href: GITHUB, name: "GitHub", what: "github.com/moshejs" },
];

/** What is behind the front door: the ways to reach him, and no form. */
export default function ContactPage({ year }: Props) {
  return (
    <Page
      path="/contact"
      name="Contact"
      title="Contact Moshe Malka: Email, LinkedIn and Quentin.Code"
      description="How to reach Moshe Malka, the New York City software engineer: email hello@moshemalka.com, LinkedIn, GitHub, or Quentin.Code for studio work."
      lede={CONTACT_LINE}
      year={year}
      type="ContactPage"
    >
      <ul className="c-ways" aria-label="Ways to reach Moshe Malka">
        <li>
          <a className="c-ways__way" href={`mailto:${EMAIL}`}>
            <span className="c-ways__name">Email</span>
            <span className="c-ways__what">{EMAIL}</span>
          </a>
          <CopyButton className="c-btn c-btn--secondary c-btn--sm" text={EMAIL} label="Copy" srDone="Email address copied" />
        </li>
        {WAYS.map((w) => (
          <li key={w.href}>
            <a className="c-ways__way" href={w.href} target="_blank" rel="me noopener noreferrer">
              <span className="c-ways__name">
                {w.name} {Icon.arrow}
              </span>
              <span className="c-ways__what">{w.what}</span>
            </a>
          </li>
        ))}
      </ul>
    </Page>
  );
}
