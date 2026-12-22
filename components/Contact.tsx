import { EMAIL, GITHUB, Icon, LINKEDIN, STUDIO } from "@/components/site/parts";

/** What to write about, in the owner's words. */
export const CONTACT_LINE =
  "Open to software engineering and engineering leadership roles that touch scale, capital, or AI, ideally all three. Or write about the software you need built.";

export function Contact() {
  return (
    <section className="c-section c-close" aria-labelledby="close-h">
      <div className="c-panel c-close__cta">
        <h2 id="close-h" className="c-h2 c-close__title">
          Get in touch
        </h2>
        <p className="c-close__text">{CONTACT_LINE}</p>
        <div className="c-ctas">
          <a className="c-btn c-btn--primary" href={`mailto:${EMAIL}`}>
            Email me
          </a>
          <a className="c-btn c-btn--ghost" href={LINKEDIN} target="_blank" rel="noopener noreferrer">
            LinkedIn {Icon.arrow}
          </a>
          <a className="c-btn c-btn--ghost" href={GITHUB} target="_blank" rel="noopener noreferrer">
            GitHub {Icon.arrow}
          </a>
          <a className="c-btn c-btn--ghost" href={STUDIO} target="_blank" rel="noopener noreferrer">
            Hire the studio {Icon.arrow}
          </a>
        </div>
      </div>
    </section>
  );
}
