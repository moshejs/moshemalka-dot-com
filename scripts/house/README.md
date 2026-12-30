# The house

The rooms behind every page are built and lit in Blender, then loaded by
`components/home/baked.ts`. Rebuild after changing a room, a material, or the
library (the shelf carries every title in `data/library.json`):

```
node scripts/house/fetch-assets.mjs   # once: scans into .house-assets/ (not committed)
node scripts/house/textures.mjs       # scans → public/house/tex
node scripts/house/rug.mjs                  # and art*.mjs: what no scan covers
node scripts/house/spines.mjs         # letters the books
node scripts/house/shelf.mjs          # where each one stands → data/shelf.json
blender -b --python scripts/house/city.py                     # skyline (invented), day and night
blender -b --python scripts/house/build.py -- preview /tmp/x  # test renders
blender -b --python scripts/house/build.py -- bake quick      # rough, ~2 min, into .house-assets/quick
blender -b --python scripts/house/look.py -- .house-assets/quick /tmp/x 1 0 living   # what a bake looks like
blender -b --python scripts/house/build.py -- bake            # the real one, on an M2 Ultra 10 min or more
node scripts/room-poster.mjs http://localhost:3000            # stills, with the site running
```

- Blender 5.2 or later. `kit.py` has the modelling helpers, `common.py` what more
  than one room uses. Each area has its own file (`entry`, `kitchen`,
  `livingroom`, `landing`, `den`, `bedroom`) and `rooms.py` puts them in the shell.
- Surfaces are in `materials.json` and, for one area, `materials/<area>.json`;
  the site reads the same files.
- `ONLY=kitchen,entry` before a preview builds just those areas, in seconds.
- The light is baked twice, lamps and sky, for the site to mix by the hour. A
  light made with `light(..., sky=True)` is daylight; every other light, and
  anything that glows, is a lamp. `PHASE=day` or `PHASE=night` previews one alone;
  the last two numbers given to `look.py` are how much of each.
- Light by the vertex is noisy on fine meshes. Cloth named in `SOFT` in `bake.py` has
  it evened out; add a new cloth there if it comes out blotchy.
- Faces no camera can see are left out of the export, so bake again after
  moving a camera somewhere new.
- The site draws only the front of a face, and Blender both: a sheet that faces in
  looks right in a preview and is missing on the site.
- `art.mjs` and `art-entrykitchen.mjs` each cut one picture off a wall in the
  owner's photographs, `.house-assets/ref/`. Those are never committed.
- What opens is modelled inside `with part("fridge"):` (`PARTS` in `kit.py`), which
  exports it apart from the rest. `lib/opens.ts` says how it moves and where its button
  is, `components/home/opens.ts` moves it. What can only be seen once something is open
  goes in `part("inside")`, or `cull()` takes it out. It is lit as it was baked, shut.
- What stands where, the light files and the budget: `docs/HOUSE-PLAN.md`.
- The cameras come from `lib/house.ts`. TV, screens, pictures, the
  watch and the skyline are added live by `components/home/scene.ts`.
- What is in the frames is listed in `components/home/pictures/`; the photographs
  are the owner's, exported by `scripts/places.mjs`.
- Furniture and material scans are from polyhaven.com, all CC0.
