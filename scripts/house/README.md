# The house

The rooms behind every page are built and lit in Blender, then loaded by
`components/home/baked.ts`. Rebuild after changing a room, a material, or the
library (the shelf carries every title in `data/library.json`):

```
node scripts/house/fetch-assets.mjs   # once: scans into .house-assets/ (~190 MB, not committed)
node scripts/house/textures.mjs       # scans → public/house/tex
node scripts/house/rug.mjs
node scripts/house/spines.mjs         # letters the books
node scripts/house/shelf.mjs          # where each one stands → data/shelf.json
blender -b --python scripts/house/city.py                     # skyline (invented)
blender -b --python scripts/house/build.py -- preview /tmp/x  # test renders
blender -b --python scripts/house/build.py -- bake            # ~10 min on an M2 Ultra
node scripts/room-poster.mjs http://localhost:3000            # stills, with the site running
```

- Blender 5.2 or later. `kit.py` has the modelling helpers, `rooms.py` what is
  in each room, `materials.json` the surfaces (shared with the site).
- The plan and cameras come from `lib/house.ts`. TV, screens, pictures, the
  watch and the skyline are added live by `components/home/scene.ts`.
- The framed photographs are the owner's, exported by `scripts/places.mjs`.
- Furniture and material scans are from polyhaven.com, all CC0.
