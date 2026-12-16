import React, { useState } from "react";
import {
  OSS_PACKAGES,
  ROLES,
  TOOLS,
  careerYears,
  formatRange,
  formatTenure,
  tenureMonths,
  type Role,
} from "@/lib/portfolio";
import { CopyButton, Icon } from "@/components/site/parts";

const NPM_PROFILE = "https://www.npmjs.com/~moshejs";

/* ── Work ──────────────────────────────────────────────────────────── */

function RoleRow({
  role,
  open,
  onToggle,
  months,
  maxMonths,
}: {
  role: Role;
  open: boolean;
  onToggle: () => void;
  months: number;
  maxMonths: number;
}) {
  const panelId = `role-${role.id}`;
  return (
    <li className="c-role" data-open={open}>
      <h3 className="c-role__head">
        <button
          type="button"
          className="c-role__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className="c-role__main">
            <span className="c-role__company">{role.company}</span>
            <span className="c-role__line">{role.role}</span>
          </span>
          <span className="c-role__when">
            <span className="c-role__dates">{formatRange(role.start, role.end)}</span>
            <span className="c-role__tenure">
              <span className="c-role__track" aria-hidden="true">
                <span
                  className="c-role__bar"
                  style={{ "--w": `${Math.max(6, Math.round((months / maxMonths) * 100))}%` } as React.CSSProperties}
                />
              </span>
              <span>{formatTenure(months)}</span>
            </span>
          </span>
          {Icon.chevron}
          <span className="c-sr">{open ? "Hide details" : "Show details"}</span>
        </button>
      </h3>
      <div className="c-role__panel" id={panelId} hidden={!open}>
        <p className="c-role__summary">{role.summary}</p>
        <ul className="c-role__highlights">
          {role.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        <ul className="c-chips" aria-label="Tools">
          {role.tools.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {role.link && (
          <a className="c-textlink" href={role.link.href} target="_blank" rel="noopener noreferrer">
            {role.link.label} {Icon.arrow}
          </a>
        )}
      </div>
    </li>
  );
}

export function Work({ asOf }: { asOf: number }) {
  const tenure = (r: Role) => tenureMonths(r.start, r.end, new Date(asOf));
  const maxMonths = Math.max(...ROLES.map(tenure));
  const [openId, setOpenId] = useState<string | null>(ROLES[0].id);
  return (
    <section className="c-section" id="work" aria-labelledby="work-h">
      <div className="c-sechead">
        <h2 id="work-h" className="c-h2">
          Roles
        </h2>
        <p className="c-secmeta">
          {ROLES.length} roles · {formatRange(ROLES[ROLES.length - 1].start, null)}
        </p>
      </div>
      <ol className="c-panel c-roles">
        {ROLES.map((role) => (
          <RoleRow
            key={role.id}
            role={role}
            open={openId === role.id}
            onToggle={() => setOpenId((cur) => (cur === role.id ? null : role.id))}
            months={tenure(role)}
            maxMonths={maxMonths}
          />
        ))}
      </ol>
    </section>
  );
}

/* ── Open source ───────────────────────────────────────────────────── */

// Copy and example from the us-equity-market-calendar README, as published on
// npm (v2.0.0). Every return value below was checked against that release.
function FeaturedPackage() {
  return (
    <figure className="c-panel c-feature">
      <div className="c-feature__copy">
        <p className="c-feature__name">us-equity-market-calendar</p>
        <p className="c-feature__text">
          Stocks keep their own calendar: closed on Good Friday, out at 1&nbsp;p.m. on Christmas
          Eve, shut for unscheduled closures like the day of mourning for President Carter. Python
          has <code>pandas_market_calendars</code>; JavaScript had no maintained equivalent. So I
          wrote one from the NYSE&rsquo;s rules: accurate from 1971, with DST-aware session times.
        </p>
        <CopyButton
          className="c-install"
          text="npm install us-equity-market-calendar"
          srDone="Install command copied"
          label={
            <>
              <span className="c-install__prompt" aria-hidden="true">
                $
              </span>{" "}
              npm install us-equity-market-calendar
            </>
          }
        />
      </div>
      <pre className="c-code" aria-label="Example usage of us-equity-market-calendar">
        <code>
          <span className="tok-k">import</span> <span className="tok-p">{"{"}</span>
          {"\n  "}isTradingDay<span className="tok-p">,</span> sessionClose
          <span className="tok-p">,</span> isMarketOpen<span className="tok-p">,</span>
          {"\n"}
          <span className="tok-p">{"}"}</span> <span className="tok-k">from</span>{" "}
          <span className="tok-s">&quot;us-equity-market-calendar&quot;</span>
          <span className="tok-p">;</span>
          {"\n\n"}
          <span className="tok-f">isTradingDay</span>
          <span className="tok-p">(</span>
          <span className="tok-s">&quot;2026-04-03&quot;</span>
          <span className="tok-p">);</span>
          {" "}
          <span className="tok-c">{"// false"}</span>
          {"\n"}
          <span className="tok-f">sessionClose</span>
          <span className="tok-p">(</span>
          <span className="tok-s">&quot;2026-12-24&quot;</span>
          <span className="tok-p">);</span>
          {" "}
          <span className="tok-c">{'// "13:00"'}</span>
          {"\n"}
          <span className="tok-f">isMarketOpen</span>
          <span className="tok-p">(</span>
          <span className="tok-k">new</span> <span className="tok-f">Date</span>
          <span className="tok-p">());</span>
          {"   "}
          <span className="tok-c">{"// true / false"}</span>
        </code>
      </pre>
    </figure>
  );
}

// Packages are ranked by npm downloads (last month, checked 2026-11-13).
// The top one is the hero above; the next three fill the grid, and the rest
// are one click away on npm.
const TOP_PACKAGES = ["options-greeks", "benchmyrepo", "futures-calendar"];
const FEATURED = TOP_PACKAGES.map((name) => {
  const pkg = OSS_PACKAGES.find((p) => p.name === name);
  if (!pkg) throw new Error(`TOP_PACKAGES lists unknown package ${name}`);
  return pkg;
});

export function OpenSource() {
  return (
    <section className="c-section" id="open-source" aria-labelledby="os-h">
      <div className="c-sechead">
        <h2 id="os-h" className="c-h2">
          Open source
        </h2>
        <p className="c-secmeta">{OSS_PACKAGES.length} packages on npm · zero dependencies</p>
      </div>
      <p className="c-lede">
        Typed TypeScript libraries for rates and Treasury math, options, FX and volatility, market
        structure, startup equity, and a few things off the desk.
      </p>
      <FeaturedPackage />
      <ul className="c-pkgs c-pkgs--grid">
        {FEATURED.map((p) => (
          <li key={p.name} className="c-pkg">
            <a
              className="c-pkg__name"
              href={`https://www.npmjs.com/package/${p.name}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {p.name}
              {Icon.arrow}
            </a>
            <p className="c-pkg__group">{p.group}</p>
            <p className="c-pkg__summary">{p.desc}</p>
          </li>
        ))}
      </ul>
      <a className="c-textlink" href={NPM_PROFILE} target="_blank" rel="noopener noreferrer">
        All {OSS_PACKAGES.length} packages on npm {Icon.arrow}
      </a>
    </section>
  );
}
/* What I help move (restored on main in #20; plain rows here). */
const MOVEMENTS = [
  { asset: "Capital", venue: "across exchanges" },
  { asset: "Data", venue: "through pipelines" },
  { asset: "Interfaces", venue: "moving portfolios" },
  { asset: "People", venue: "across cities" },
] as const;

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen",
  "Nineteen", "Twenty", "Twenty-one", "Twenty-two", "Twenty-three", "Twenty-four", "Twenty-five"];

/* ── What I'm after ────────────────────────────────────────────────── */

export function About({ asOf }: { asOf: number }) {
  const years = careerYears(asOf);
  const yearsWord = NUMBER_WORDS[years] ?? String(years);
  return (
    <section className="c-section c-about" aria-labelledby="about-h">
      <div className="c-about__text">
        <h2 id="about-h" className="c-h2">
          What I&rsquo;m after
        </h2>
        <ul className="c-moves" aria-label="What I help move">
          {MOVEMENTS.map((m) => (
            <li key={m.asset}>
              <span className="c-moves__asset">{m.asset}</span> {m.venue}
            </li>
          ))}
        </ul>
        <p>
          I&rsquo;m interested in leverage: the kind you get from code that moves capital,
          systems that scale without drama, and teams that outlast their founders.
        </p>
        <p>
          {yearsWord} years in, the pattern is consistent. I join where the stakes are
          measured in milliseconds or millions, build the thing, raise the people, and leave
          the platform stronger than the slide deck said it would be. Lately that means
          putting AI to work inside real products, not demos.
        </p>
      </div>
      <div className="c-about__stack">
        <h3 className="c-h3">What I build with</h3>
        <ul className="c-chips">
          {TOOLS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
