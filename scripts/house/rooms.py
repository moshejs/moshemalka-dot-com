"""Puts the house together: the shell of each floor, then what is in each area.
Every area has its own file, so several can be worked on at once; see
docs/HOUSE-PLAN.md for who owns what."""
from common import *
import bedroom, den, entry, kitchen, landing, livingroom

# in this order, so each piece keeps its random grain and seed
DOWN = [("living", livingroom.build), ("landing", landing.stairs), ("kitchen", kitchen.build), ("entry", entry.build)]
UP = [("landing", landing.hall), ("den", den.build), ("bedroom", bedroom.build)]
AREAS = ("entry", "kitchen", "living", "landing", "den", "bedroom")

def build(only=None):
    """Both shells, and every area or just those named."""
    for zone, shell, areas in (("down", shell_down, DOWN), ("up", shell_up, UP)):
        state["zone"] = zone
        shell()
        for name, make in areas:
            if not only or name in only:
                make()
    state["zone"] = "down"
    stairwell()
    # daylight at the den's window is sky, whoever put it there
    wx, wy = WINDOW[:2]
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.data.type == "AREA" and (o.location - P(wx, wy, BACK2)).length < 0.25:
            o["sky"] = True
    dusk()

# How far the outer walls, floors and ceilings run past each other at the
# corners. Edges that only touch let light in.
OUT, BACK_ = 0.1, BACK - 0.14

def shell_down():
    # (x0, x1, y0, y1, z0, z1, material)
    def slab(x0, x1, y0, y1, z0, z1, m):
        box(x1 - x0, y1 - y0, z1 - z0, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m)
    W, z = X + OUT, WELL[2]
    slab(-W, W, -0.04, 0, BACK_, FRONT + OUT, "floor")
    slab(-W, WELL[0], H, H + 0.24, BACK_, FRONT + OUT, "ceiling")
    slab(WELL[0], W, H, H + 0.24, BACK_, WELL[1], "ceiling")
    slab(WELL[0], W, H, H + 0.24, z, FRONT + OUT, "ceiling")
    slab(-W, HALL, 0, H, FRONT, FRONT + OUT, "wall")
    slab(-W, -X, 0, H, BACK_, FRONT, "wall")
    slab(X, W, 0, H, BACK_, z, "wall")
    # the front hall: blue on the end of the stairs, the side, the front and the stub
    slab(WELL[0], X, 0, H, z, z + 0.02, "entry-wall")
    slab(X, W, 0, H, z, FRONT, "entry-wall")
    slab(HALL, HALL + 0.1, 0, H, FRONT - STUB, FRONT, "entry-wall")
    d0, d1, top = FDOOR
    pierced((HALL, d0, d1, W), (0, top, H), FRONT, FRONT + OUT, "entry-wall")
    pierced((-X, DL, DR, X), (0, DT, H), BACK_, BACK, "wall")
    skirting(-X + 0.009, BACK, -X + 0.009, 4.1, 0)  # as far as the fridge
    skirting(DR, BACK + 0.009, X, BACK + 0.009, 0)
    balcony_door(0); curtains(0, 2.48)

def shell_up():
    def slab(x0, x1, y0, y1, z0, z1, m):
        box(x1 - x0, y1 - y0, z1 - z0, ((x0 + x1) / 2, F + (y0 + y1) / 2, (z0 + z1) / 2), m)
    W = X + OUT
    slab(-W, WELL[0], -0.03, 0, BACK_, BACK2 + OUT, "floor")
    slab(WELL[0], W, -0.03, 0, BACK_, WELL[1], "floor")
    slab(WELL[0], W, -0.03, 0, WELL[2], BACK2 + OUT, "floor")
    for x0, x1 in ((-W, -X), (X, W)):
        slab(x0, x1, 0, H2, BACK_, 0.36, "wallBed")
        slab(x0, x1, 0, H2, 0.36, SPLIT, "wall")
        slab(x0, x1, 0, H2, SPLIT, BACK2 + OUT, "wallDen")
    slab(-W, W, H2, H2 + 0.06, BACK_, BACK2 + OUT, "ceiling")
    def across(z, d0, d1, near, far, dh=2.08):
        # two skins, so each room gets its own colour
        for z0, z1, m in ((z - 0.052, z, near), (z, z + 0.052, far)):
            pierced((-X, d0, d1, X), (0, dh, H2), z0, z1, m, F)
        # the casing: the head sits on the posts, never in them, or the shared
        # corners would be baked black
        for x in (d0, d1):
            box(0.07, dh - 0.035, 0.14, (x, F + (dh - 0.035) / 2, z), "trim", 0.005)
        box(d1 - d0 + 0.07, 0.07, 0.14, ((d0 + d1) / 2, F + dh, z), "trim", 0.005)
    across(SPLIT, 0.46, 1.42, "wall", "wallDen")
    across(0.36, 0.48, 1.38, "wallBed", "wall")
    slab(0.33, 0.43, 0, H2, 0.412, SPLIT - 0.052, "wall")

def stairwell():
    """Closes the gap between the floors and faces the cut edges round the stairs."""
    x, z0, z1 = WELL
    box(OUT, F - H, z1 - z0, (X + OUT / 2, (H + F) / 2, (z0 + z1) / 2), "wall")
    h, y = F - H - 0.03, (H + F - 0.03) / 2
    box(0.014, h, z1 - z0, (x + 0.007, y, (z0 + z1) / 2), "trim", 0.002, seg=1)
    # let into the wall at one end and the piece above at the other, so no crack is left
    box(X - x + 0.01, h, 0.014, ((x + 0.01 + X + 0.02) / 2, y, z0 + 0.007), "trim", 0.002, seg=1)

def world(color, strength):
    w = bpy.context.scene.world or bpy.data.worlds.new("sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (*color, 1)
    bg.inputs["Strength"].default_value = strength

def dusk():
    """Evening outside, for previews: blue from above, the last orange through the doors."""
    world((0.16, 0.17, 0.36), 0.35)
    for y in (0, F):
        light("AREA", (DM, y + 1.5, BACK - 1.7), 68.0, (1, 0.5, 0.33), 2.6, (DM + 0.5, y + 0.6, 0), 2.2, sky=True)

def lamps_only():
    """Everything artificial, at evening strength: the "lamps" layer."""
    for o in [o for o in bpy.data.objects if o.type == "LIGHT" and o.get("sky")]:
        bpy.data.objects.remove(o)
    world((0, 0, 0), 0)

def sky_only():
    """White daylight through the doors and the window: the "sky" layer. Lamps
    go, and so does the glow of shades, strips and flames. `sky` in lib/daylight.ts
    colours it. A white card held up in an open doorway would read about 1."""
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(o)
    for m in bpy.data.materials:
        for n in (m.node_tree.nodes if m.node_tree else ()):
            s = n.inputs.get("Emission Strength") or (n.inputs.get("Strength") if n.type == "EMISSION" else None)
            if s:
                for l in list(s.links):
                    m.node_tree.links.remove(l)
                s.default_value = 0
    white = (1, 1, 1)
    def panel(at, w, h, aim, level):  # level: how bright it is to look at
        light("AREA", at, level * math.pi * w * h, white, w, aim, h, sky=True)
    for y in (0, F):
        # the bright upper sky, past the balcony, and the paler view filling the door
        panel((DM, y + 3.2, BACK - 2.6), 4.2, 3.0, (DM, y + 0.9, BACK + 0.6), 3.2)
        panel((DM, y + DT / 2, BACK - 0.135), DR - DL - 0.1, DT - 0.1, (DM, y + DT / 2, 0), 3)
    wx, wy, ww, wh = WINDOW
    panel((wx, wy, BACK2 - 0.056), ww, wh, (wx, wy - 0.35, BACK2 - 2), 6)
    world(white, 0.25)  # little: only chance finds it from indoors, which is noise
