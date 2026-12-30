# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three audiences, all confirmed as primary; a visit is a win for any of them:

- **Hiring and leadership evaluators.** Recruiters, VPs, and CTOs sizing Moshe up for engineering-leader roles. Success: they reach out by LinkedIn or email.
- **Prospective Quentin.Code clients.** Founders and business owners who might hire his studio. Success: they click through to quentin.software.
- **Peers and search engines.** Engineers, people who use his npm packages, and Google. Here the site is the canonical "Moshe Malka" entity page that separates him from people with the same name.

## Product Purpose

moshemalka.com is Moshe Malka's personal site: it says who he is, what he has built, and how to reach him. It also anchors the "Moshe Malka" search entity. Success means a visitor quickly understands he is the founder and principal engineer of Quentin.Code, a New York City engineer writing software since 2008, can trust that, and can act on it: contact him, hire the studio, or follow a profile.

## Positioning

**Founder & principal engineer at Quentin.Code** (owner decision 2026-11-11; replaces the "Software Engineer & Engineering Leader" headline from PR #19): writes software since 2008, leads and mentors teams, ships products with AI, based in New York City. The headline title only; the career history keeps every role as it is. Open to software engineering and engineering leadership roles that touch scale, capital, or AI. Site copy, meta tags, and structured data must all say the same thing and match his LinkedIn bio.

What sets him apart: deep fintech and trading-systems experience combined with consumer-product and studio work. A namesake can't truthfully claim that track record.

## Operating Context

- People mostly arrive from a Google search for "Moshe Malka", a LinkedIn profile click, or links on GitHub, Stack Overflow, npm package READMEs, and quentin.software.
- The search results compete with other people of the same name: a prominent rabbi, real-estate agents in Miami and Brooklyn, an Israeli painter, and a staff software engineer in Israel. The site has to make it clear right away which Moshe Malka this is.
- Contact is by email (hello@moshemalka.com) and LinkedIn (linkedin.com/in/moshenyc).

## Capabilities and Constraints

- **Stack (existing):** Next.js 13 (pages router), React 18, TypeScript, Tailwind 3, plus hand-written theme CSS in `styles/theme.css`. Portfolio data and pure utilities live in `lib/portfolio.ts`, which stays framework-free and is unit-tested with Jest.
- **Pages:** home plus one page per room (see "The homepage is his home"), the 3D `/study`, and a 404.
- **SEO entity signals are load-bearing.** The Person/WebSite/ProfilePage JSON-LD `@graph`, canonical URL, OG/Twitter tags, robots.txt, and sitemap.xml must survive every change. `sameAs` lists only his real profiles: linkedin.com/in/moshenyc, github.com/moshejs, stackoverflow.com/users/7381252/moshe, instagram.com/justmoshemalka. Never add namesakes' accounts (for example IG @moshemmalka or github.com/Moshe-Malka).
- **Location is New York City only.** There is no Miami presence. The current "NYC ↔ MIA" / "dual desk" copy is wrong and must go (owner-confirmed 2026-10-05).
- **Career dates:** career start is 2008 (`CAREER_EPOCH` = 2008-06-01). Experience figures everywhere must agree with "since 2008".
- **Employer names are allowed on this site.** The owner confirmed on 2026-10-05 that naming past and present employers is fine here. The no-employer-names rule applies to side projects and other public content (npm packages, quentin.software, client sites), not to moshemalka.com.

## Brand Commitments

- **Name and title:** "Moshe Malka — Founder & principal engineer, Quentin.Code", New York City.
- **Studio name:** Quentin.Code (www.quentin.software), the one display name everywhere (owner decision 2026-11-11). "Quentin Software" and "Quentin Code" survive only as `alternateName` in structured data. npm profile ~moshejs.
- **Structured-data title:** Person `jobTitle` is "Founder & principal engineer" (owner decision 2026-11-11). The Person (`https://moshemalka.com/#person`) and Organization (`https://www.quentin.software/#organization`) nodes are shared with quentin.software; keep their name, description and `sameAs` identical on both sites.
- **Restraint:** after the July 2026 simplification, the owner's standing direction is one confident idea over gimmicks. Don't bring back ambient animation layers, audio or haptics, or decorative chrome.
- **The Milgauss stays as it is (owner direction, 2026-12-02):** the watch is part of who Moshe is, his material identity. Keep the model exactly as built in `components/watch/scene.ts`, dial text and coronet included; this replaces the "unbranded" wording below. It may be moved or scaled, never altered, and it must not upstage him: in the hero the copy and the portrait lead, the watch sits beside them.
- **The site is a home, in 3D (owner direction, 2026-12-14, revised 2026-12-15):** a visitor should feel "Moshe as a website". One house (`components/home/`, `lib/house.ts`) stays mounted behind every page. You arrive in the living room; the stairs lead to the den and the bedroom. Clicking a thing walks you to it and its page opens beside it as a panel (a sheet on phones); the URL is real, so links, Back and search all work: TV `/music`, bookshelf `/study` (you take the real books off it; `/books` is the same shelf as a list), chessboard `/life`, watch `/life#things`, desk `/work`, screens `/projects`, photo wall `/places`, bed `/now`, front door `/contact`, fondue pot `/life#home`, suit stand `/life#wardrobe`. The front door and the kitchen are at the front of the same floor, and the plan is `docs/HOUSE-PLAN.md`. **The rooms hold the objects of his real apartment** (owner direction, 2026-12-21): his sofa, rug, orchid, balloon dog, suit stand, turning bookcase and so on, modelled from his photographs, which are never committed. Taken out at his request on 2026-12-21: the tissue box, the throw and the bee pillow on the bed, and the lines about his parents, fondue and his mom's review; the watch moved from the living room to the dresser by his bed. The layout is invented and the skyline is not his view. **The light follows the time of day in New York** (owner direction, 2026-12-21: keep "the evening light, skyline and warm colors" but make it depend on the time of day, "like a sunrise clock"): dawn, day, dusk and night, moving smoothly, the same for every visitor (`lib/daylight.ts`). Dusk is the look on share images. By day some lamps stay on in the front hall, the kitchen and the den, which get little or no daylight. The stairs are labelled "Work & projects", since nothing in the living room said where his work is, and the den's screens show the front pages of two of his products, Gamatria and Hebrabic (owner go-ahead, 2026-12-26). Rejected on the way: a floor-plan drawing ("looks like a blueprint", "still feels like a résumé") and things opening separate full pages ("opens the old website"); a separate 3D study behind the bookshelf ("I don't like how the study transitions… keep the features but integrate it better", 2026-12-16), so the library is now the living-room bookcase itself; and a Kabbalah page, sky and drawings on every wall ("too much kabbalah", 2026-12-16), so Shevirah is one project among the others. The walls hold the owner's own travel photographs, only from Wall Atlas plates screened as clear: no people, no logos, no protected works. One exception to that rule: the painting of his name, MOSHE, from his own den wall, which the owner agreed to on 2026-12-21; it is another artist's work and stays a single, small picture. Kandinsky's "Composition 8" (1923) in the front hall is in the public domain. The library has its own entry in the room switcher, because it got lost when only `/books` linked to it ("why did we lose the library", 2026-12-15). The rooms are modelled and lit in Blender from scanned materials (`scripts/house/README.md`) after the first version, modelled in code, looked "low poly and cheap". No employers or email button before you click something. Every view has a still for each time of day in `public/house/` for before the 3D loads and where it can't; regenerate with `scripts/room-poster.mjs` after changing the scene. Page layouts use container queries on the panel, not the viewport. Nothing in the scene or copy carries an address, unit, dimensions or neighbourhood; `lib/house.test.ts` checks the copy. `/life` copy (`lib/life.ts`) is in the owner's own words; add nothing the owner didn't say.
- **Live stats live off the homepage (owner decision, 2026-12-02; split 2026-12-14 into `/music` for Spotify and `/now` for Oura):** the Spotify and Oura bands moved off the homepage so the career history follows the hero directly. The TV in the living room shows the current track and opens `/music`.
- **A love letter on the kitchen counter opens Two Libertines (owner direction, 2026-12-29):** an open letter and its sealed envelope, labelled "A love letter, from two libertines", lead to casanova.quentin.software in a new tab. It is the first thing in the house that leaves it. He is open to more objects that lead to Quentin.Code projects; each needs his go-ahead. The letter's words are generated, signed by the two characters and not by him.
- **The home can be used (owner direction, 2026-12-30):** things in the rooms open, run or light when pressed, by a dot on them, on the thing itself, or by keyboard: the fridge and freezer, two cupboards, microwave, oven, stove, tap, a fork for the fondue, the living-room curtains and the den's window; and you can step out on the balcony (`/#balcony`; also `/#fridge`, `/#stove`, `/#fondue`). Only where the live 3D runs; the stills stand in elsewhere. What is in the fridge and cupboards is invented, with no labels or brands. Flames and water move only while they are on, and go off when you walk away. No sound.
- **Motion (owner direction, 2026-11-12, updated 2026-12-15):** motion answers the visitor: the camera walks where you click and turns when you drag. Nothing loops in the background except the watch's seconds hand; the daylight moves too slowly to see. An earlier "time machine" (scrolling the Work list wound the watch back through each role) was removed at the owner's request: do not bring it back.
- **The trading-desk metaphor is not binding.** Positions, tape, tear sheets, the ⌘K terminal, and the Milgauss palette are the current execution only. A future redesign may replace them.

## Evidence on Hand

- Headshot: `public/moshe.jpg`. OG image: `public/og-image.jpg`. Favicon and apple-touch icon are in `public/`.
- Career record with dated roles and shipped work: `EXEC_LOG` and `POSITIONS` in `lib/portfolio.ts`.
- Public work: 30 zero-dependency TypeScript packages on npm (every package the registry lists for maintainer moshejs) (list in `OSS_PACKAGES`, lib/portfolio.ts), repos under github.com/moshejs. Also a Stack Overflow profile (about 2.7k reputation) and the Quentin.Code studio with its client sites.
- **Absent, so never fabricate:** testimonials, client quotes, press coverage, speaking credits, metrics not already in the career record.

## Product Principles

1. **Unmistakably this Moshe Malka.** Every surface should help both people and search engines tell him apart from his namesakes.
2. **One confident idea.** Restraint beats spectacle. Cut anything that doesn't do work.
3. **Leader, not just builder.** Show leading teams and shipping with AI, not only individual output.
4. **Every path ends in a channel.** Whichever audience is reading, the next step (email, LinkedIn, or quentin.software) is always one move away.
5. **Truthful and consistent.** Titles, dates, and claims match LinkedIn and the structured data, and nothing is invented.

## Accessibility & Inclusion

No product-specific requirement has been set beyond good web practice. The page already respects `prefers-reduced-motion` and uses ARIA on the terminal dialog and the expandable tear sheets. Keep both.
