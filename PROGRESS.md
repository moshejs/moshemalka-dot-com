# Progress: the house as his real apartment

Merged and live since 2026-12-21 (pull requests 57 and 58). Branch
`house/work-in-sight` (2026-12-26) labels the stairs "Work & projects", keeps some
lamps on by day in the front hall, the kitchen and the den, and puts Gamatria and
Hebrabic on the den's screens (`scripts/den-screens.mjs`).
The plan is `docs/HOUSE-PLAN.md`, how to build it `scripts/house/README.md`, the
owner's direction `PRODUCT.md`.

## Done (2026-12-21)

- Every room holds modelled versions of his own objects; the stock furniture and
  its textures are out. Front door (`/contact`) and kitchen (`/life#home`) added.
- The light follows New York time: lamps and daylight are baked apart and mixed by
  the hour. `?time=HH:MM` shows any hour. 136 stills, one per view, shape and phase.
- Late at night the lamps are turned down and a little blue comes in from the city;
  dusk is unchanged.
- Walking: one planned path at a bounded speed; one skyline instead of two that
  flickered; the TV's clock and song no longer overlap.
- Full bake: 545,866 triangles (main has 563,462); `down.bin` 3.08 MB, `up.bin` 3.43 MB.
- Share images retaken, at dusk.
- Review round: suit jackets, stairs, front cabinet, fridge and cupboards remodelled
  where they looked wrong; rug cream and rose-brown, monstera with its cream flecks; four of his own photographs
  along the hall upstairs. On a phone a `/life#...` link keeps the room in sight, labels
  sit on their things with an arrow for what is out of frame, and a long walk shows
  the page after 2.2 s. The light catches up smoothly when a tab is opened again.

Checked on a local production build: typecheck, lint (0 errors, 2 old warnings),
210 tests, smoke, axe (0 violations). `walk-check.mjs`, 60 walks: three clean runs,
and one before them with a single 4.2 rad/s reading on a phone walk whose plan
never passes 2.3, so taken for a late frame. Lighthouse, median of 3, desktop: 100 in all
four on all ten pages. Mobile: 100 in all but performance, which is 100 on `/` and
`/study`, 95 `/books` `/contact`, 94 `/projects` `/music` `/life`, 93 `/work`,
92 `/now` `/places`.

## Next

- Graphics, needs Blender and a new bake: dark slits where the bedroom wall meets
  the ceiling, angular outlines on the kitchen stools and pendant lamp, lumpy suit
  jackets, a flat bed cover and flat kitchen cupboard fronts.
- The MOSHE painting hangs at the owner's request; it is another artist's work, with
  a small illegible signature.
- Not tried: a real phone, a window wider than 1440 px, waking a real laptop (a
  returning tab was simulated by moving the clock).
- Mobile performance on the pages with a panel is 92 to 95: the still is the largest
  paint at about 3 s on a simulated slow phone.
- Google: eight pages are in the results; sitelinks are automatic. Look at Search
  Console again a few weeks after this ships.
