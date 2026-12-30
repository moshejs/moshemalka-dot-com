# The house: plan and contract

Law for everyone working on the 3D house. If something here is wrong, say so in
your report; do not quietly build something else. Code is the source of truth
for cameras (`lib/house.ts`) and shared numbers (`scripts/house/common.py`).

Nothing here is a survey. It is an invented plan that holds the owner's own
objects. The repo is public: no reference photo is ever committed, and nothing
from them is reproduced that is on the "never" list at the end.

## Look

Warm and walnut, and evening at dusk: keep that. The light follows the hour in
New York. What changed is the objects. His recognisable
things replace stock ones, at real proportions, with bevelled edges and properly
modelled silhouettes. The last version was turned down as "low poly and cheap".
Judge a render by eye beside the photo before calling it done.

## Coordinates

Metres. x across, y up, balconies at -z. `F` = 2.95 is the upstairs floor; heights
upstairs are written F+h. In Python, positions are given the same way and `kit.P`
turns them into Blender's. `rot` 0 faces +z, +90 degrees faces +x, -90 faces -x,
180 faces -z.

| | x | z | ceiling |
|---|---|---|---|
| Downstairs | -2.4 to 2.4 | -3.2 (balcony) to 5.7 (front wall) | 2.65 |
| Upstairs | -2.4 to 2.4 | -3.2 (balcony) to 7.8 | F+2.5 |
| Balcony door, both floors | -2.05 to -0.38 | -3.2 | top 2.28 |
| Stairs, solid under the treads | 1.48 to 2.4 | -0.55 (foot) to 3.35 (top) | |
| Bedroom / hall wall | door 0.48 to 1.38 | 0.36 | |
| Hall / den wall (`SPLIT`) | door 0.46 to 1.42 | 4.3 | |

**Shell change:** the front wall moved from z 5.2 to **5.7** (`FRONT`) so the
kitchen has a 1.2 m aisle and the front door a 2.2 m view. Nothing upstairs moved.

```
 z -3.2  balcony door | portrait | TV wall ............. |
         lamp  sofa   | rug, table with the chessboard   | bookcase
         sofa         |                                  |
 z -0.5  .............|..................................| foot of the stairs
 z  0.2  cabinet      |                                  | stairs, going up
                      |                                  | towards +z
 z  1.7  .............|..................................|
         monstera     |      living camera (0.1, 3.3)    |
 z  3.35 .............|..................................| end of the stairs
         fridge       | aisle | peninsula, stools | way  | FRONT HALL
         sink  washer | cooker| corner   | shelves|stub| door | cabinet
 z  5.7  x -2.4 ........... 0.15 ...... 0.95 ... 1.29-2.15 ... 2.4
```

## Views

Poses live in `lib/house.ts`; moving one means a new bake and new stills.

| View | URL | Stands at | Looks at | fov |
|---|---|---|---|---|
| entry | `/#entry` | 0.6, 1.52, 3.0 | 1.8, 1.2, 5.7 | 50 |
| entry, tall | | 0.85, 1.54, 2.75 | 2.25, 1.25, 5.6 | 62 |
| kitchen | `/#kitchen` | 0.95, 1.6, 3.0 | -0.85, 1.12, 5.5 | 52 |
| kitchen, tall | | 0.85, 1.6, 2.8 | -0.2, 1.08, 5.5 | 66 |
| door | `/contact` | 1.3, 1.5, 3.5 | 1.74, 1.2, 5.7 | 50 |
| pot | `/life#home` | 0.1, 1.44, 3.4 | -0.17, 1.0, 4.3 | 44 |
| stand | `/life#wardrobe` | -0.3, F+1.5, -0.35 | -1.68, F+0.83, -1.05 | 48 |
| bedroom (moved) | `/#bedroom` | 0.95, F+1.55, 0.2 | -0.86, F+0.95, -3.2 | 56 |
| living, tall | `/` | -0.1, 1.58, 3.75 | -0.62, 0.98, -3.2 | 70 |
| screens | `/projects` | -0.3, 4.3, 6.2 | -0.07, 4.06, 7.5 | 54 |

living (wide), tv, shelf, library, chess, watch, den, desk, gallery and bed are
as they were. `door`, `pot`, `stand` and the other things have no tall pose of
their own: a phone opens the lens by 14 degrees.

Walking: `entry` and `kitchen` are zones of the downstairs floor; each joins the
living room through one waypoint near (0.8, 1.54, 2.7), between the stairs and the
stools. `lib/house.test.ts` checks every pair of views against the solid things
below. Keep these clear above 1.15 m: x 0.8 to 1.44 for z 1.2 to 3.4, and
x 0.8 to 2.1 for z 3.4 to 5.6.

## What goes where

"Photo n" is `.house-assets/ref/n.jpg`. Centres unless a range is given.

### Entry (`entry.py`) — massing is in; model it properly

| Object | Place | Notes |
|---|---|---|
| Blue wall | x > 0.95 on the front wall, x 2.4 for z > 3.35, the end of the stairs, and a stub at x 0.95 to 1.05, z 5.4 to 5.7 | in the shell (`rooms.py`), material `entry-wall` #5b7383 |
| Front door | x 1.29 to 2.15, top 2.03, flush with z 5.7 | plain white slab, casing, brass knob on the +x side at y 0.98, hinges on the -x side. Nothing else on it |
| Narrow white cabinet | against x 2.4, 0.2 deep, z 4.44 to 5.06, 1.06 high | photo 5: moulded top; black marble tray, sunglasses, the bearded figurine |
| Picture ledge and Kandinsky | ledge y 1.6, z 4.38 to 5.12; print centre y 1.85, z 4.75, about 0.62 x 0.42, faces -x, leaning | "Composition 8" (1923, public domain). Only the printed painting is taken from the photo, squared up |
| WELCOME hooks | under the ledge, y 1.42, z 4.75, 0.5 wide | mustard board, white letters, white backboard, three steel hooks |
| Ceiling light | 1.72, 2.62, 4.45 | |

### Kitchen (`kitchen.py`) — massing is in; model it properly

| Object | Place | Notes |
|---|---|---|
| Counter run | x -2.4 to 0.15, z 5.06 to 5.7, top 0.93 | black speckled granite, polished |
| Cooker | x -1.21 to -0.45 | steel, gas grates, black glass, curved back panel |
| Dishwasher | x -1.81 to -1.21 | steel with a black strip |
| Sink and gooseneck tap | x -2.35 to -1.85 | bowl of oranges beside it |
| Cupboards | y 1.42 to 2.59, 0.34 deep | pale vertical grain, long steel bar handles; two frosted-glass flaps over the sink |
| Microwave | x -0.83, y 1.42 to 1.82 | |
| Fridge | x -2.38 to -1.65, z 4.18 to 4.94, 1.79 high, door faces +x | steel, freezer on top |
| Peninsula | x -0.45 to 0.35, z 3.95 to 5.06, top 0.93; base x -0.43 to 0.13 | overhangs on the stool side |
| Stools | 0.47 at z 4.22 and 4.78 | tufted black, low back, chrome post; keep inside x 0.8 |
| **Fondue pot** (spot) | -0.17, 0.93, 4.3 | on its burner, forks beside it; the label points at y 1.2 |
| Mug | on the peninsula, clear of the pot | white, plain |
| Two walnut shelves | x 0.31 to 0.73, y 1.35 and 1.75, on the front wall | red balloon dog on the upper; on the lower no portrait |
| Backsplash | y 0.93 to 1.41 | split stone, warm grey |
| Floor | x -2.4 to 0.15, z 3.95 to 5.06 | terracotta tile inset, 6 mm at most |

### Living room (`livingroom.py`), stairs and hall (`landing.py`)

| Object | Place | Notes |
|---|---|---|
| Reclining sofa | the couch's place: x -2.35 to -1.35, z -2.4 to 0 | photo 1: grey weave, three seats, fat arms, piping |
| Two patterned cushions | on it | grey with a white key pattern |
| Nested round tables | large: -0.42, -0.8, radius 0.45, **top at y 0.4075**; small: 0.12, -1.35, radius 0.27, top 0.33 | brass rods and ring, clear glass (thin, pale; see "Glass") |
| Chessboard (spot) | unchanged: -0.42, 0.4075, -0.8 | it stands on the large table |
| Rug | unchanged: 2.4 x 3.2 at -0.3, -1.1 | new drawing in `rug.mjs`: cream with rose-brown blocks and dashes. It writes `rug`, which the den and bedroom stop using |
| TV console | unchanged: 1.2, z -2.96, top 0.476 | slatted walnut; pink orchid, books, a puzzle cube |
| TV, portrait, sea-cave picture | unchanged | the TV picture is live |
| Monstera in a wicker basket | -0.03, 0, -2.8 | coir poles; between the curtain and the console, where it is seen |
| Slatted cabinet | unchanged, top 0.9975 | nothing on it |
| Bookcase | unchanged | `data/shelf.json` and the library page depend on it |
| Arc lamp | unchanged | it lights the table |
| Oak banister | foot of the stairs, x 1.52, z -0.55, and the hall rail x 1.46 | photo 11: ball-topped newel, turned balusters, warm oak |
| Hall | red canvas with the crown, bamboo hamper, three-armed lamp with red glass shades | the canvas beside the bedroom door, faces +z |
| Hall photographs | three on the hall wall at z 1.1, 2.2, 3.3, one over the stairs at z 3.05, centres F+1.5 | his, the same files as `/places`; they give a turn in the hall something to pass |
| Post at the head of the stairs | x 1.485, z 3.3 | one, which takes the stair rail and the hall rail |

### Den (`den.py`)

| Object | Place | Notes |
|---|---|---|
| Desk | unchanged: -0.55, 7.38, top F+0.74, 1.9 x 0.76 | walnut |
| Two screens | **unchanged to the millimetre** | their pictures are live |
| Microphone on its arm | right-hand end of the desk | black |
| Mesh office chair | 0.16, F, 6.56 | replaces the leather lounge chair |
| White cabinet with lamp | -1.95, F, 7.52; 0.75 x 0.45 x 0.72 high | photo 12: three drawers, two shelves of papers; steel folding lamp on it |
| MOSHE painting | centre -0.55, F+1.87, on z 7.8, 1.3 x 0.417, faces -z | each letter an animal, palm trees, mustard mount. Only the painting is taken from the photo, squared up in `art.mjs`; see PRODUCT.md |
| Turning white bookcase | 0.655, F, 7.5; 0.4 square, 1.65 high | photo 13: slatted corners. The books in it are blank and invented |
| Cream recliner | 1.31, F, 6.93, turned to face the room | |
| Zigzag book tower | 1.0, F, 7.66 | photo 12 |
| Six travel photographs | unchanged | `/places` depends on them |
| Window | unchanged | the drawers under it go |

### Bedroom (`bedroom.py`)

| Object | Place | Notes |
|---|---|---|
| Bed | unchanged: 1.28, -1.5 | navy quilt, white skirt, nothing on it |
| Bedside tables and lamps | unchanged | white; square cream shades |
| White dresser | against x -2.4, z -2.5 to -1.2, 0.48 deep, 0.86 high (was centred on z -1.35) | flat fronts, no handles; travel clock and plain bottles, no labels |
| TV | over it: x -2.36, F+1.55, z -1.85, 1.23 x 0.7, tilted down | off; replaces the round mirror |
| **Suit stand** (spot) | -1.51, F, -1.02 | round marble and wood base, dark post, two jackets, tray on top at about F+1.18. Within 0.24 of its post |
| Second dresser | against z -3.2, x 0.05 to 1.55, 0.4 deep, 0.78 high | snake plant in a ribbed white pot. The watch (spot) is live on it at 0.62, -2.95: keep 0.15 round it clear |
| Three sea prints | y F+1.5, x 0.42, 0.8, 1.18 on z -3.2, 0.34 square, white frames, wide mounts | cut from the owner's own Punta Cana photograph |
| Rug | 2.2 x 2.74 at -0.77, -1.25 | cream pile, raised concentric arcs: model the ridges |
| Curtains, balcony | charcoal with a fine white line; an egg chair hangs outside at -1.43, -3.96 |
| Ceiling light | -0.3, F+2.46, -1.4 | flat disc with a steel rim |

## Materials

- Shared: `scripts/house/materials.json`. For what more than one area uses.
- Each area adds its own in `scripts/house/materials/<area>.json`. Names start with
  the area: `entry-`, `kitchen-` | `living-`, `landing-` | `den-` | `bed-`. A dot
  in a name breaks the export. A clash with another file stops the build.
- Fields: `color`, `rough`, `metal`, `tile`, `set` (a scanned set: plaster,
  herringbone, walnut, oak, boucle, linen, velvet), `map`, `diff`, `nor`,
  `repeat`, `double`, `emit` with `power`. Blender and the site read the same file.
- A drawn texture is made by the area's own script, `art-<area>.mjs` (the den has
  `art.mjs`, the living room also `rug.mjs`), and written to both
  `.house-assets/tex/<area>-x.jpg` and `public/house/tex/<area>-x.webp`; the
  material names it in `diff`. 1024 px at most, 512 where it will do.
- Glass: `"glass": true` and an `opacity`; it is drawn see-through, last.
- The site draws only the front of a face, Blender both. A surface made from an
  open sheet must face out, or be `double`, which is baked from its brighter side.
- Two boxes that meet in one plane show a line where they meet, and two that
  overlap in one plane flicker or bake as dots. Make it one mesh (`pierced()` in
  `common.py`, `carcass()` in `landing.py`), or let one 2 mm behind the other.
- New scans would need an entry in `components/home/baked.ts`; none are needed.
- Drawing calls grow with materials: aim for eight new ones or fewer per area.

## Pictures on walls

Model the frame with `frame()`; the image is hung live. Each area lists its own in
`components/home/pictures/{entry,living,den,bedroom}.ts`, images in
`public/house/wall/`. The image sits 2 mm in front of the frame's backing: for a
frame at 25 mm off the wall, 23 mm. `lean` tips it back.

## Lamps

The runtime adds a shine for four lamps a floor (`LAMPS` in `scene.ts`) and a glow
round some. Final positions, which the models must
match:

| Floor | Lamp | At |
|---|---|---|
| down | arc lamp | -1.36, 1.66, -1.97 |
| down | table lamp | 0.6, 0.78, -2.94 |
| down | kitchen pendant | -0.9, 1.9, 3.1 |
| down | front hall | 1.72, 2.45, 4.45 |
| up | den ceiling | 0.1, F+2.17, 5.9 |
| up | den desk lamp, now on the white cabinet | -1.8, F+1.12, 7.35 |
| up | bedside, both | 2.14, F+0.76, -0.35 and -2.65 |

The bookcase strip gives up its place in `LAMPS` to the front hall.

## Light contract

The light is baked in **two layers** for each floor:

- **lamps**: everything artificial, at evening strength. No sky, no sun.
- **sky**: neutral white daylight through the balcony doors and the den window
  only. Every lamp, screen, strip and candle off.

At run time, per pixel or per vertex:

    fell = lamps * lamps here + sky * skyColor

`lamps here` is `lampLevel` in the living room and the bedroom. In the front hall,
the kitchen and the den (z over about 3, both floors) it is `innerLevel`, which
keeps some lamps on by day: little or no daylight reaches those rooms.

and `fell` goes on exactly as it does today (`light_` in `baked.ts`).

| File | Holds |
|---|---|
| `public/house/<floor>-light.webp`, `-light-small.webp` | lamps, 2048 and 1024 px |
| `public/house/<floor>-sky.webp`, `-sky-small.webp` | sky, same UVs, may be smaller (1024 and 512) |
| `public/house/<floor>.bin` | geometry, and both layers for the vertex-lit groups |

`<floor>` is `down` or `up`.

- Lightmaps: 8 bits a channel, stored as a cube root: `value = (stored^3) * 2`, for
  both layers (`LIGHT_CEIL` in `baked.ts`, `CEIL` in `light.mjs`).
- Vertex light: RGBA8, stored as a square root: `value = stored^2 * ceil`. A `vc`
  group has byte offsets `light` (lamps) and `sky`, each `verts * 4` bytes, 4-byte
  aligned. A `lm` group has `light` (its lightmap UVs), and no `sky`: both
  lightmaps share those UVs.
- Header: `ceil` for lamps and `skyCeil` for sky, each per floor.
- Both ceilings are 2.0. Light over 1.2 is eased towards it with its hue kept.
- Bake the sky at a strength where a wall in open daylight by the doors comes out
  near 1. `skyColor` is linear RGB that scales it, and may exceed 1.
- The clock is New York's for every visitor, as elsewhere on the site
  (`lib/nyTime.ts`). `lib/daylight.ts` holds the types; it works
  out the real solar altitude at 40.7, -74.0 (the city, not a home), smooth in
  time, tested across both clock changes and both solstices.
- Emissive materials (`shade`, `led`, screens) are not in either layer; the
  runtime dims them with `lampLevel`. The skyline is the runtime's too, from
  images made by `city.py`.

Stills: `public/house/<view>[-tall]-<phase>.webp`, phase one of `dawn`, `day`,
`dusk`, `night`, every view wide and tall. A script in the head picks one
(`lib/still.ts`).

## What opens

All of it is in `lib/opens.ts`. Its light is baked with everything shut and is not worked
out again: the insides have lamps of their own, the fridge's glow on the floor is drawn on,
and drawn curtains take `BEHIND` (0.84) off that floor's daylight. Doors into the kitchen
aisle swing about 100 degrees and stay clear of each other's fronts. What you opened
shuts when you walk away, except the curtains and the den's window. The balcony is a
zone of its own in `lib/house.ts`, reached through the right half of the sliding door.

## Budget

Before this work the house was 563,462 triangles, `down.bin` 3.01 MB and `up.bin`
3.44 MB. Stay under **700,000** triangles and 4.3 MB a file, gzipped. The leafy
plants and cloth are where triangles go. The latest counts are in `PROGRESS.md`.

## Checking your work

```
ONLY=kitchen SAMPLES=32 blender -b --python scripts/house/build.py -- preview /tmp/x kitchen kitchen-tall pot
```

Seconds for entry and kitchen, longer where cloth settles. Add `-tall` to any view
for a phone. Run one bake at a time.

## Never

Nothing private from the photographs, nobody in them, and nothing that says where
the home is. If in doubt, leave it out and ask the owner.
