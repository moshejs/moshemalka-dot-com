import { Icon, STUDIO_NAME } from "@/components/site/parts";
import { ROLES } from "@/lib/portfolio";
import { trackStudioClick } from "@/lib/studioClick";

const STUDIO_WORK = "https://www.quentin.software/work";
// The studio's own contact form: the one place a project starts.
const STUDIO_CONTACT = "https://www.quentin.software/#contact";

/* ── Studio ────────────────────────────────────────────────────────── */

export function Studio() {
  const studio = ROLES.find((r) => r.id === "quentin");
  return (
    <section className="c-section" id="studio" aria-labelledby="studio-h">
      <div className="c-panel c-studio">
        <div className="c-studio__copy">
          <h2 id="studio-h" className="c-h2">
            {STUDIO_NAME}
          </h2>
          <p className="c-studio__text">
            My solo studio: AI-first product development, prototypes that ship, and fractional
            CTO work for early-stage teams.{" "}
            <a href={STUDIO_WORK} target="_blank" rel="noopener noreferrer">
              See the studio&rsquo;s work
            </a>
            .
          </p>
          <p className="c-studio__text">
            Founders and CTOs can hire me for consulting or a build through the studio. To start,
            tell me what you&rsquo;re building on the studio&rsquo;s contact form.
          </p>
          <a
            className="c-btn c-btn--primary"
            href={STUDIO_CONTACT}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackStudioClick("work_start_project")}
          >
            Start a project {Icon.arrow}
          </a>
        </div>
        <ul className="c-studio__work" aria-label="Recent studio work">
          {studio?.highlights.slice(0, 3).map((h) => {
            const [client, ...rest] = h.split(": ");
            return (
              <li key={h}>
                <span className="c-studio__client">{client}</span>
                <span className="c-studio__what">
                  {rest.join(": ").replace(/^./, (c) => c.toUpperCase())}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
