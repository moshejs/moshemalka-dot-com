"""What is in the house, room by room. Same plan as lib/house.ts and
components/home/scene.ts, which add the live parts: TV, screens, pictures,
watch, city and stars. The exact pieces and colours are stand-ins."""
import json, math
import bpy
from mathutils import Vector
from kit import *

X, BACK, FRONT, H = 2.4, -3.2, 5.2, 2.65
F, H2, BACK2 = 2.95, 2.5, 7.8
TOP2 = F + H2
WELL = (1.48, 0.45, 3.35)
DL, DR, DT = -2.05, -0.38, 2.28
DM = (DL + DR) / 2
WARM = (1.0, 0.79, 0.56)

def skirting(x0, z0, x1, z1, y, mat="trim", h=0.13):
    L = math.hypot(x1 - x0, z1 - z0)
    rot = math.atan2(-(z1 - z0), x1 - x0)
    box(L, h, 0.018, ((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2), mat, 0.005, rot)

def balcony_door(y, mat="black", open_=False):
    """Two sliding panels; open, one is pushed back behind the other."""
    for x in (DL + 0.03, DL + 0.12 if open_ else DM, DR - 0.03):
        box(0.05, DT, 0.07, (x, y + DT / 2, BACK - 0.06), mat, 0.004)
    for yy in (0.03, DT - 0.03):
        box(DR - DL, 0.05, 0.07, (DM, y + yy, BACK - 0.06), mat, 0.004)
    box(0.018, 0.3, 0.03, ((DL + 0.12 if open_ else DM - 0.045), y + 1.05, BACK - 0.012), "brass", 0.006)

def curtains(y, top, mat="curtain"):
    curtain(DL - 0.3, DL + 0.2, y + 0.012, y + top, BACK + 0.12, mat, 7, 3)
    curtain(DR - 0.16, DR + 0.3, y + 0.012, y + top, BACK + 0.12, mat, 6, 8)
    cyl(0.011, 2.45, (DM, y + top + 0.015, BACK + 0.12), "brass", 16, euler=(0, math.pi / 2, 0))
    for x in (DM - 1.225, DM + 1.225):
        lathe([(0, -0.02), (0.018, -0.01), (0.022, 0), (0.018, 0.01), (0, 0.02)], (x, y + top + 0.015, BACK + 0.12), "brass", 16)

def shade_lamp(at, r0=0.16, r1=0.11, h=0.2, watts=28.0, base=None):
    """A fabric drum shade, open both ends, with the bulb inside it."""
    x, y, z = at
    lathe([(r0, 0), (r1, h), (r1 - 0.003, h), (r0 - 0.003, 0), (r0, 0)], at, "shade", 48)
    for r, yy in ((r0, 0), (r1, h)):
        lathe([(r, yy - 0.004), (r + 0.002, yy), (r, yy + 0.004), (r - 0.004, yy), (r, yy - 0.004)], at, "brass", 48)
    light("POINT", (x, y + h * 0.45, z), watts, WARM, 0.035)

def planter(at, r=0.17, h=0.3, mat="stone"):
    lathe([(0, 0), (r * 0.78, 0), (r * 0.82, 0.01), (r, h - 0.012), (r - 0.006, h), (r - 0.02, h), (r - 0.026, h - 0.05), (0, h - 0.05)], at, mat)

def book_stack(at, items, rot=0):
    y = at[1]
    for i, (w, d, t, mat) in enumerate(items):
        a = rot + (i * 0.37 % 0.3) - 0.12
        box(w, t - 0.006, d - 0.008, (at[0], y + t / 2, at[2]), "paper", 0, a)
        for yy in (y + 0.0015, y + t - 0.0015):
            box(w + 0.006, 0.003, d, (at[0], yy, at[2]), mat, 0.001, a, 1)
        y += t

def library(x_back, z0, z1, rows, row_h, depth, base):
    """The bookcase, with the real books on it, spines lettered."""
    books = json.load(open(ASSETS + "/books.json"))
    L, top = z1 - z0, base + rows * row_h
    mid = (z0 + z1) / 2
    box(0.016, top, L, (x_back - 0.01, top / 2, mid), "walnut")
    for i in range(rows + 1):
        box(depth, 0.03, L, (x_back - depth / 2, base + i * row_h, mid), "walnut", 0.003)
    bays = 3
    for i in range(bays + 1):
        box(depth + 0.004, top + 0.015, 0.03, (x_back - depth / 2 - 0.002, (top + 0.015) / 2, z0 + i * L / bays), "walnut", 0.003)
    box(depth - 0.05, base, L - 0.03, (x_back - depth / 2 + 0.02, base / 2, mid), "black")
    bw = L / bays
    for i in range(bays):  # doors below, light above
        z = z0 + (i + 0.5) * bw
        for s in (-1, 1):
            box(0.018, row_h - 0.04, bw / 2 - 0.02, (x_back - depth + 0.004, base + row_h / 2, z + s * bw / 4), "walnut", 0.003)
            box(0.012, 0.12, 0.008, (x_back - depth - 0.012, base + row_h / 2, z + s * 0.035), "brass", 0.003)
        for r in range(2, rows + 1):
            box(0.012, 0.005, bw - 0.06, (x_back - depth + 0.035, base + r * row_h - 0.018, z), "led")
    slots = [(r, b) for r in (2, 3, 1, 4) for b in range(bays)]
    k, used = 0, 0.0
    cloth, fill = [], rnd
    for bi, b in enumerate(books):
        t, h, d = b["t"], min(b["h"], row_h - 0.06), b["d"]
        gap = (0.05, 0.16, 0.1)[k % 3]
        if used + t > bw - 0.05 - gap and k < len(slots) - 1:
            k, used = k + 1, 0.0
        r, bay = slots[k]
        z = z0 + bay * bw + 0.022 + used + t / 2
        used += t + 0.0012
        y = base + r * row_h + 0.015
        front = x_back - depth + 0.045 + (bi * 7 % 5) * 0.003
        one_book(b, front, y, z, t, h, d)
    # what sits beside the books
    yy = lambda r: base + r * row_h + 0.015
    zz = lambda bay, f: z0 + (bay + f) * bw
    scan("ceramic_vase_01", (x_back - 0.16, yy(4), zz(2, 0.72)), 0, 0.68)
    scan("brass_candleholders", (x_back - 0.16, yy(4), zz(2, 0.38)), 0.4, 0.7, keep=["holder_02"], ratio=0.5)
    book_stack((x_back - 0.17, yy(4), zz(0, 0.36)), [(0.17, 0.24, 0.03, "linen"), (0.16, 0.22, 0.026, "rust"), (0.15, 0.2, 0.03, "moss")])
    lathe([(0, 0), (0.05, 0), (0.085, 0.05), (0.09, 0.09), (0.06, 0.14), (0.035, 0.16), (0.04, 0.175), (0.03, 0.175), (0, 0.15)], (x_back - 0.17, yy(4), zz(1, 0.5)), "clay")
    scan("potted_plant_04", (x_back - 0.15, yy(3), zz(2, 0.86)), 1.0, 0.95)

def one_book(b, front, y, z, t, h, d):
    """Boards, a rounded spine lettered from the atlas, and the page block."""
    bm = bmesh.new()
    lay = bm.loops.layers.uv.new("UVMap")
    u0, v0, u1, v1 = b["uv"]
    # outline from above: back edge, round the spine, back edge again
    n = 6
    ring = [(d, -t / 2, 0.0)]
    for i in range(n + 1):
        a = i / n
        ring.append((0.006 * (1 - math.sin(a * math.pi)), -t / 2 + t * a, a))
    ring.append((d, t / 2, 1.0))
    lo = [bm.verts.new((dx, -dz, 0)) for dx, dz, _ in ring]
    hi = [bm.verts.new((dx, -dz, h)) for dx, dz, _ in ring]
    for i in range(len(ring) - 1):
        f = bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
        spine = 0 < i < len(ring) - 2
        for l, (a, vv) in zip(f.loops, ((ring[i][2], 0), (ring[i + 1][2], 0), (ring[i + 1][2], 1), (ring[i][2], 1))):
            uu = u0 + (u1 - u0) * (a if spine else 0.12 if i == 0 else 0.88)
            l[lay].uv = (uu, v0 + (v1 - v0) * (vv if spine else 0.3))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.0022)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = finish(bm, "book", "bookcloth", P(front, y, z), 0, "lm", 40, uv=False)
    ob.modifiers.clear()
    box(d - 0.012, h - 0.008, t - 0.005, (front + d / 2 + 0.001, y + h / 2, z), "paper")

# ── Downstairs ──────────────────────────────────────────────────────────────
def living():
    state["zone"] = "down"
    L, mid = FRONT - BACK, (FRONT + BACK) / 2
    box(X * 2, 0.04, L, (0, -0.02, mid), "floor")
    def slab(x0, x1, z0, z1):
        box(x1 - x0, 0.24, z1 - z0, ((x0 + x1) / 2, H + 0.12, (z0 + z1) / 2), "ceiling")
    slab(-X, WELL[0], BACK, FRONT); slab(WELL[0], X, BACK, WELL[1]); slab(WELL[0], X, WELL[2], FRONT)
    box(X * 2 + 0.2, H, 0.1, (0, H / 2, FRONT + 0.05), "wall")
    for s in (-1, 1):
        box(0.1, H, L, (s * (X + 0.05), H / 2, mid), "wall")
    box(DL + X, H, 0.14, ((-X + DL) / 2, H / 2, BACK - 0.07), "wall")
    box(X - DR, H, 0.14, ((X + DR) / 2, H / 2, BACK - 0.07), "wall")
    box(DR - DL, H - DT, 0.14, (DM, (H + DT) / 2, BACK - 0.07), "wall")
    skirting(-X + 0.009, BACK, -X + 0.009, FRONT, 0)
    skirting(DR, BACK + 0.009, X, BACK + 0.009, 0)
    balcony_door(0); curtains(0, 2.48)

    # TV and the cabinet under it
    tv = (1.22, 1.4)
    box(1.53, 0.875, 0.035, (tv[0], tv[1], BACK + 0.045), "screen", 0.006)
    scan("modern_wooden_cabinet", (tv[0] - 0.02, 0, BACK + 0.24), 0, 0.7, ratio=0.6)
    frame(0.4, 0.52, (0.08, 1.58, BACK + 0.02), 0, "walnut", matt=1)
    lathe([(0, 0), (0.06, 0), (0.085, 0.05), (0.08, 0.12), (0.03, 0.17), (0.014, 0.19), (0.012, 0.26), (0, 0.26)], (0.6, 0.476, BACK + 0.26), "ceramic")
    shade_lamp((0.6, 0.7, BACK + 0.26), 0.13, 0.1, 0.17, 14)
    book_stack((1.72, 0.476, BACK + 0.27), [(0.24, 0.17, 0.03, "rust"), (0.21, 0.15, 0.024, "linen"), (0.19, 0.14, 0.02, "moss")], 0.1)
    scan("potted_plant_02", (0.06, 0, BACK + 0.5), 2.2, 1.12, ratio={"potted_plant_02_dirt": 0.05})

    # the couch
    cx, cz = -X + 0.56, -1.2
    sofa = []
    sofa.append(cushion(0.98, 0.2, 2.34, (cx, 0.21, cz), "boucle", 0.05, 0.004, welt=False, cuts=20))
    for i, dz in enumerate((-0.53, 0.53)):
        sofa.append(cushion(0.8, 0.2, 1.05, (cx + 0.1, 0.395, cz + dz), "boucle", 0.07, 0.028, seed=i + 1))
        cushion(0.22, 0.5, 1.03, (cx - 0.3, 0.68, cz + dz), "boucle", 0.085, 0.015, euler=(0, -0.16, 0), seed=i + 4)
    for dz in (-1.17, 1.17):
        sofa.append(cushion(1.0, 0.46, 0.2, (cx, 0.36, cz + dz), "boucle", 0.085, 0.006, seed=9, welt=False))
    cushion(0.17, 0.62, 2.34, (cx - 0.42, 0.44, cz), "boucle", 0.07, 0.004, welt=False, cuts=20)
    for sx in (-0.4, 0.4):
        for sz in (-1.05, 1.05):
            cyl(0.02, 0.11, (cx + sx, 0.055, cz + sz), "walnut", 20)
    scan("throw_pillows_01", (cx - 0.02, 0.5, cz - 0.62), math.pi / 2, 0.82, mat="rust", keep=["pillow01"])
    scan("throw_pillows_01", (cx - 0.02, 0.5, cz - 0.5), math.pi / 2, 0.8, mat="moss", keep=["pillow02"])
    ground = box(5, 0.02, 5, (0, -0.005, cz), "floor", name="tmpfloor")
    drape(1.3, 0.7, (cx + 0.46, 0.55, cz + 0.28), "throw", [*sofa, ground], 70, 0.018, 0.012, relax=2, tuck=True)
    bpy.data.objects.remove(ground)
    # the lamp over the end of it
    tube([(-2.2, 0.03, -2.72), (-2.2, 0.7, -2.72), (-2.2, 1.5, -2.72), (-2.12, 2.05, -2.64), (-1.75, 2.22, -2.3), (-1.42, 2.05, -2.02), (-1.36, 1.93, -1.97)], 0.012, "brass", 16)
    cyl(0.16, 0.045, (-2.2, 0.0225, -2.72), "stone", 56, 0.008)
    lathe([(0.02, 0.2), (0.07, 0.19), (0.14, 0.15), (0.185, 0.08), (0.2, 0), (0.196, 0), (0.18, 0.078), (0.136, 0.145), (0.02, 0.19)], (-1.36, 1.74, -1.97), "brass", 56)
    lathe([(0, 0.02), (0.04, 0.03), (0.055, 0.07), (0.04, 0.11), (0, 0.12)], (-1.36, 1.73, -1.97), "led", 24)
    light("SPOT", (-1.36, 1.72, -1.97), 140.0, WARM, 0.09, (-1.36, 0, -1.97), spot=2.5)
    light("POINT", (-1.36, 1.69, -1.97), 18.0, WARM, 0.08)
    frame(1.3, 0.8125, (-X + 0.025, 1.62, cz), math.pi / 2, "black")

    # rug and table
    rug(2.4, 3.2, (-0.3, 0.002, -1.1))
    tx, tz = -0.36, -1.02
    top = box(0.78, 0.035, 1.34, (tx, 0.39, tz), "walnut", 0.017, seg=4)
    for s in (-1, 1):
        for q in (-1, 1):
            tube([(tx + s * 0.28, 0.375, tz + q * 0.5), (tx + s * 0.34, 0.016, tz + q * 0.58)], 0.016, "walnut", 16)
    box(0.5, 0.014, 0.94, (tx, 0.18, tz), "walnut", 0.005)
    book_stack((tx, 0.187, tz + 0.1), [(0.3, 0.23, 0.032, "moss"), (0.28, 0.2, 0.026, "linen")], 0.2)
    def chess(o, w):
        n = o.name.split(".")[0]
        c = w.translation.copy()
        q = 0.058
        bb = [w @ Vector(v) for v in o.bound_box]
        mx = (min(v.x for v in bb) + max(v.x for v in bb)) / 2
        shift = Vector((0, 0, 0))
        if "king" in n or "queen" in n:
            shift.x = -2 * mx  # set up the right way round: queens on d
        side = 1 if "white" in n else -1
        mv = {"pawn_white_05": (0, 2), "pawn_black_04": (0, 2), "pawn_white_03": (0, 1), "knight_white_02": (1, 2), "knight_black_02": (-1, 2),
              "knight_black_01": (1, 2), "bishop_white_02": (3, 3), "bishop_black_01": (3, 3)}.get(n.replace("piece_", ""))
        if mv:
            shift += Vector((mv[0] * q, -side * mv[1] * q, 0))
        return Matrix.Translation(shift) @ w
    scan("chess_set", (-0.42, 0.4075, -0.8), 0.18, 0.86, ratio=0.35, edit=chess)
    lathe([(0, 0), (0.035, 0), (0.042, 0.012), (0.045, 0.08), (0.042, 0.08), (0.038, 0.014), (0, 0.012)], (-0.2, 0.4075, -1.42), "ceramic", 32)
    book_stack((-0.48, 0.4075, -1.42), [(0.25, 0.18, 0.026, "rust"), (0.22, 0.16, 0.02, "linen")], -0.25)

    # the cabinet the bed folds out of
    cbx, cbz, cw, ch = -X + 0.32, 0.95, 1.55, 0.98
    box(0.6, ch - 0.1, cw, (cbx, ch / 2 + 0.03, cbz), "walnut", 0.004)
    box(0.64, 0.035, cw + 0.04, (cbx, ch, cbz), "walnut", 0.006)
    box(0.54, 0.08, cw - 0.06, (cbx, 0.04, cbz), "black")
    n = 46
    for i in range(n):
        if abs(i - (n - 1) / 2) < 1:
            continue
        box(0.018, ch - 0.16, 0.02, (cbx + 0.309, ch / 2 + 0.03, cbz - cw / 2 + 0.04 + i * (cw - 0.08) / (n - 1)), "oak", 0.004, seg=1)
    for s in (-1, 1):
        box(0.014, 0.22, 0.012, (cbx + 0.332, ch / 2 + 0.05, cbz + s * 0.035), "brass", 0.004)
    top = ch + 0.0175
    scan("pot_enamel_01", (-1.98, top, 0.92), 0.5, 1.15, ratio=0.6)
    box(0.18, 0.03, 0.13, (-1.64, top + 0.015, 0.4), "walnut", 0.008, 0.5)
    scan("ceramic_vase_01", (-2.1, top, 1.5), 0, 0.8)
    frame(0.5, 0.68, (-X + 0.025, 1.72, 1.15), math.pi / 2, "walnut")

    library(X, -3.14, -0.8, 5, 0.385, 0.31, 0.09)

    # stairs
    sx, sw, sz0, n = 1.94, 0.92, -0.55, 15
    rise, run = F / n, 0.26
    side = sx - sw / 2
    for i in range(n):
        y, z = rise * (i + 1), sz0 + run * (i + 0.5)
        box(sw + 0.03, 0.04, run + 0.035, (sx - 0.015, y - 0.02, z - 0.018), "walnut", 0.008)
        box(sw, y - 0.04, run, (sx, (y - 0.04) / 2, z), "trim")
        for dz in (-0.065, 0.065):
            h = 0.9 + dz * rise / run
            cyl(0.007, h, (side + 0.04, y + h / 2, z + dz), "black", 10)
    tube([(side + 0.04, rise + 0.86, sz0 + 0.02), (side + 0.04, rise * n + 0.9, sz0 + run * (n - 0.5))], 0.021, "walnut", 20)

    # kitchen, behind you
    for i in range(4):
        box(0.64, 0.8, 0.58, (-2.03 + i * 0.65, 0.49, FRONT - 0.29), "walnut", 0.004)
        box(0.64, 0.7, 0.34, (-2.03 + i * 0.65, 1.86, FRONT - 0.17), "oak", 0.004)
        box(0.2, 0.012, 0.014, (-2.03 + i * 0.65, 0.83, FRONT - 0.59), "brass", 0.004)
    box(2.64, 0.04, 0.64, (-1.05, 0.92, FRONT - 0.32), "stone", 0.006)
    box(2.6, 0.55, 0.012, (-1.05, 1.22, FRONT - 0.006), "stone")
    box(2.5, 0.006, 0.02, (-1.05, 1.505, FRONT - 0.25), "led")
    box(0.8, 1.9, 0.7, (0.7, 0.95, FRONT - 0.35), "ceramic", 0.015)
    scan("modern_ceiling_lamp_01", (-0.9, H - 1.173 * 0.8, 3.1), 0, 0.8, ratio=0.5)
    light("POINT", (-0.9, 1.9, 3.1), 52.0, (1, 0.8, 0.58), 0.16)
    light("AREA", (-0.2, H - 0.03, 0.5), 44.0, (1, 0.8, 0.6), 1.6, (-0.2, 0, 0.5), 2.6)
    light("AREA", (tv[0], tv[1], BACK + 0.09), 5.0, (1, 0.62, 0.42), 1.4, (tv[0], tv[1], 0), 0.8)

    # balcony
    box(3.4, 0.06, 1.4, (DM, -0.04, BACK - 0.83), "deck")
    rail(0, BACK - 1.45)
    scan("potted_plant_01", (-1.82, -0.01, BACK - 0.75), 0.4, 0.95, ratio=PLANT1)

PLANT1 = {"potted_plant_01_leaves": 0.3, "potted_plant_01_pebbles": 0.04}

def rail(y, z):
    tube([(DM - 1.7, y + 1.04, z), (DM + 1.7, y + 1.04, z)], 0.02, "black", 16)
    box(3.4, 0.02, 0.02, (DM, y + 0.08, z), "black")
    for i in range(29):
        cyl(0.006, 0.96, (DM - 1.68 + i * 0.12, y + 0.56, z), "black", 8)

# ── Upstairs ────────────────────────────────────────────────────────────────
def upstairs():
    state["zone"] = "up"
    L2, mid2 = BACK2 - BACK, (BACK2 + BACK) / 2
    split = 4.3
    def boards(x0, x1, z0, z1):
        box(x1 - x0, 0.03, z1 - z0, ((x0 + x1) / 2, F - 0.015, (z0 + z1) / 2), "floor")
    boards(-X, WELL[0], BACK, BACK2); boards(WELL[0], X, BACK, WELL[1]); boards(WELL[0], X, WELL[2], BACK2)
    for s in (-1, 1):
        wall = lambda z0, z1, m: box(0.1, H2, z1 - z0, (s * (X + 0.05), F + H2 / 2, (z0 + z1) / 2), m)
        wall(BACK, 0.36, "wallBed"); wall(0.36, split, "wall"); wall(split, BACK2, "wallDen")
    box(X * 2, 0.06, L2, (0, TOP2 + 0.03, mid2), "ceiling")
    def across(z, d0, d1, near, far, dh=2.08):
        # two skins, so each room gets its own colour
        for dz, m in ((-0.027, near), (0.027, far)):
            box(d0 + X, H2, 0.05, ((-X + d0) / 2, F + H2 / 2, z + dz), m)
            box(X - d1, H2, 0.05, ((X + d1) / 2, F + H2 / 2, z + dz), m)
            box(d1 - d0, H2 - dh, 0.05, ((d0 + d1) / 2, F + (H2 + dh) / 2, z + dz), m)
        for x in (d0, d1):
            box(0.07, dh + 0.035, 0.14, (x, F + (dh + 0.035) / 2, z), "trim", 0.005)
        box(d1 - d0 + 0.07, 0.07, 0.14, ((d0 + d1) / 2, F + dh, z), "trim", 0.005)
    across(split, 0.46, 1.42, "wall", "wallDen")
    across(0.36, 0.48, 1.38, "wallBed", "wall")
    box(0.1, H2, 3.84, (0.38, F + H2 / 2, 2.33), "wall")
    tube([(WELL[0] - 0.02, F + 0.95, 0.45), (WELL[0] - 0.02, F + 0.95, 3.4)], 0.021, "walnut", 20)
    for i in range(25):
        cyl(0.007, 0.94, (WELL[0] - 0.02, F + 0.47, 0.48 + i * 0.12), "black", 10)
    light("POINT", (0.95, TOP2 - 0.35, 2.3), 44.0, (1, 0.8, 0.58), 0.12)
    den(split)
    bedroom()

def den(split):
    box(X * 2, H2, 0.1, (0, F + H2 / 2, BACK2 + 0.05), "wallDen")
    skirting(-X, BACK2 - 0.009, X, BACK2 - 0.009, F, "trimDen")
    skirting(-X + 0.009, split, -X + 0.009, BACK2, F, "trimDen")
    skirting(X - 0.009, split, X - 0.009, BACK2, F, "trimDen")
    dx, dz, dy = -0.55, BACK2 - 0.42, F + 0.74
    box(1.9, 0.036, 0.76, (dx, dy - 0.018, dz), "walnut", 0.01)
    for s in (-1, 1):
        for q in (-0.3, 0.3):
            box(0.035, 0.7, 0.035, (dx + s * 0.86, F + 0.35, dz + q), "black", 0.003)
        box(0.035, 0.035, 0.6, (dx + s * 0.86, F + 0.02, dz), "black", 0.003)
    for s, turn in ((1, 0.14), (-1, -0.14)):
        R = math.pi + turn
        x = dx + s * 0.385
        box(0.74, 0.43, 0.016, (x, dy + 0.36, dz + 0.1), "screen", 0.004, R)
        box(0.3, 0.2, 0.03, (x, dy + 0.34, dz + 0.12), "black", 0.012, R)
        box(0.05, 0.26, 0.02, (x, dy + 0.14, dz + 0.145), "black", 0.005, R)
        box(0.24, 0.01, 0.18, (x, dy + 0.005, dz + 0.12), "black", 0.004, R)
        light("AREA", (x, dy + 0.36, dz + 0.06), 2.4, (0.75, 0.82, 1), 0.7, (x, dy + 0.3, dz - 1), 0.4)
    box(0.8, 0.004, 0.34, (dx + 0.02, dy + 0.002, dz - 0.17), "moss", 0.0015, seg=1)
    box(0.43, 0.012, 0.13, (dx + 0.08, dy + 0.01, dz - 0.18), "stone", 0.005)
    for r in range(5):
        for c in range(14):
            box(0.024, 0.008, 0.019, (dx + 0.08 - 0.195 + c * 0.03, dy + 0.019, dz - 0.18 - 0.048 + r * 0.024), "ceramic", 0.003, seg=1)
    cushion(0.06, 0.032, 0.105, (dx - 0.27, dy + 0.018, dz - 0.18), "ceramic", 0.015, 0.004, welt=False, cuts=6)
    lathe([(0, 0), (0.034, 0), (0.038, 0.006), (0.04, 0.09), (0.036, 0.09), (0.033, 0.01), (0, 0.01)], (dx + 0.62, dy, dz - 0.17), "clay", 32)
    tube([(dx + 0.655, dy + 0.07, dz - 0.17), (dx + 0.69, dy + 0.07, dz - 0.17), (dx + 0.69, dy + 0.025, dz - 0.17), (dx + 0.655, dy + 0.025, dz - 0.17)], 0.005, "clay", 8)
    scan("desk_lamp_arm_01", (dx - 0.86, dy + 0.088 * 0.62, dz - 0.12), math.pi * 0.62, 0.62, ratio=0.5, mat="brass")
    light("SPOT", (dx - 0.8, dy + 0.42, dz - 0.24), 32.0, WARM, 0.05, (dx - 0.5, dy, dz - 0.15), spot=2.3)
    light("POINT", (dx - 0.8, dy + 0.38, dz - 0.26), 8.0, WARM, 0.05)
    book_stack((dx + 0.82, dy, dz + 0.14), [(0.25, 0.18, 0.03, "rust"), (0.23, 0.17, 0.022, "linen"), (0.22, 0.15, 0.028, "moss"), (0.2, 0.14, 0.018, "linen")], 0.3)
    scan("mid_century_lounge_chair", (dx + 0.72, F, dz - 0.95), 2.3, 0.86)
    rug(2.0, 2.7, (-0.45, F + 0.002, 6.1), math.pi / 2)
    # window
    wx, wy, ww, wh = 1.55, F + 1.45, 0.95, 1.15
    for s in (-1, 0, 1):
        box(0.04, wh + 0.04, 0.05, (wx + s * ww / 2, wy, BACK2 - 0.025), "black", 0.004)
    for s in (-1, 1):
        box(ww + 0.04, 0.04, 0.05, (wx, wy + s * wh / 2, BACK2 - 0.025), "black", 0.004)
    light("AREA", (wx, wy, BACK2 - 0.06), 18.0, (0.72, 0.62, 0.95), ww, (wx, wy - 0.4, 0), wh)
    # drawers under it
    box(1.3, 0.62, 0.42, (1.6, F + 0.36, BACK2 - 0.22), "walnut", 0.004)
    for i in range(3):
        for s in (-1, 1):
            box(0.63, 0.19, 0.014, (1.6 + s * 0.322, F + 0.155 + i * 0.202, BACK2 - 0.436), "walnut", 0.003)
            lathe([(0, -0.008), (0.012, -0.004), (0.012, 0.004), (0, 0.008)], (1.6 + s * 0.322, F + 0.155 + i * 0.202, BACK2 - 0.455), "brass", 20)
    scan("brass_candleholders", (2.05, F + 0.67, BACK2 - 0.24), 1.2, 0.75, keep=["holder_02"], ratio=0.5)
    book_stack((1.75, F + 0.67, BACK2 - 0.22), [(0.28, 0.2, 0.034, "moss"), (0.25, 0.18, 0.026, "linen"), (0.22, 0.16, 0.03, "rust")], 0.15)
    scan("potted_plant_01", (0.72, F, BACK2 - 0.36), 1.0, 1.0, ratio=PLANT1)
    scan("modern_arm_chair_01", (1.72, F, 6.0), -math.pi / 2 + 0.35, 0.9, ratio=0.8)
    for i in range(6):
        frame(0.82, 0.5125, (-X + 0.025, F + (1.8 if i < 3 else 1.15), 5.06 + (i % 3) * 0.95), math.pi / 2, "walnut")
    # picture lights over them
    for i in range(3):
        z = 5.06 + i * 0.95
        tube([(-X, F + 2.2, z), (-X + 0.14, F + 2.23, z), (-X + 0.16, F + 2.2, z)], 0.006, "brass", 10)
        cyl(0.014, 0.4, (-X + 0.16, F + 2.19, z), "brass", 16, euler=(math.pi / 2, 0, 0))
        light("SPOT", (-X + 0.2, F + 2.18, z), 18.0, WARM, 0.04, (-X, F + 1.4, z), spot=2.2)
    # ceiling light
    cyl(0.005, 0.2, (0.1, TOP2 - 0.1, 5.9), "brass", 10)
    cyl(0.05, 0.02, (0.1, TOP2 - 0.01, 5.9), "brass", 32)
    lathe(ball(0.15, 20), (0.1, TOP2 - 0.33, 5.9), "shade", 48)
    light("POINT", (0.1, TOP2 - 0.33, 5.9), 95, (1, 0.8, 0.58), 0.16)

def bedroom():
    skirting(-X + 0.009, BACK, -X + 0.009, 0.31, F)
    skirting(DR, BACK + 0.009, X, BACK + 0.009, F)
    skirting(X - 0.009, BACK, X - 0.009, 0.31, F)
    box(DL + X, H2, 0.14, ((-X + DL) / 2, F + H2 / 2, BACK - 0.07), "wallBed")
    box(X - DR, H2, 0.14, ((X + DR) / 2, F + H2 / 2, BACK - 0.07), "wallBed")
    box(DR - DL, H2 - DT, 0.14, (DM, F + (H2 + DT) / 2, BACK - 0.07), "wallBed")
    balcony_door(F, open_=True); curtains(F, 2.4)
    bx, bz = 1.28, -1.5
    box(2.12, 0.16, 1.76, (bx, F + 0.2, bz), "walnut", 0.012)
    for sx in (-0.9, 0.9):
        for sz in (-0.75, 0.75):
            box(0.06, 0.12, 0.06, (bx + sx, F + 0.06, bz + sz), "walnut", 0.005)
    # channelled headboard
    for i in range(9):
        cushion(0.12, 1.0, 0.2, (X - 0.07, F + 0.72, bz - 0.8 + i * 0.2), "headboard", 0.05, 0.008, welt=False, cuts=10, seed=i)
    matt = cushion(2.0, 0.24, 1.64, (bx - 0.02, F + 0.39, bz), "linen", 0.07, 0.01, cuts=22)
    for s in (-0.4, 0.4):
        cushion(0.16, 0.42, 0.68, (X - 0.27, F + 0.69, bz + s), "linen", 0.075, 0.05, euler=(0, 0.35, 0), welt=False, seed=s)
        cushion(0.15, 0.38, 0.62, (X - 0.46, F + 0.66, bz + s * 0.96), "linen", 0.07, 0.05, euler=(0, 0.5, 0), welt=False, seed=s + 3)
    cushion(0.12, 0.26, 0.5, (X - 0.65, F + 0.62, bz), "rust", 0.055, 0.04, euler=(0, 0.6, 0), welt=True, seed=5)
    fl = box(5, 0.02, 4, (0, F - 0.005, bz), "floor", name="tmpfloor")
    duvet = drape(1.5, 2.3, (bx - 0.36, F + 0.62, bz), "linen", [matt, fl], 80, 0.024, 0.028, stiff=10, relax=3, slack=0.07)
    bpy.data.objects.remove(fl)
    blanket = drape(0.62, 2.3, (bx - 0.72, F + 0.72, bz), "rust", [duvet], 60, 0.022, 0.009, stiff=8, relax=2)
    for z in (bz - 1.15, bz + 1.15):
        scan("side_table_01", (X - 0.26, F, z), math.pi / 2, 0.86)
        lathe([(0, 0), (0.05, 0), (0.07, 0.03), (0.075, 0.09), (0.05, 0.15), (0.015, 0.18), (0.01, 0.23), (0, 0.23)], (X - 0.26, F + 0.47, z), "ceramic", 36)
        shade_lamp((X - 0.26, F + 0.67, z), 0.14, 0.105, 0.18, 24)
    book_stack((X - 0.3, F + 0.195, bz + 1.15), [(0.22, 0.16, 0.026, "moss"), (0.2, 0.15, 0.03, "rust")], 1.4)
    # dresser
    dz, dd = -1.35, 0.46
    box(dd, 0.72, 1.3, (-X + 0.25, F + 0.5, dz), "walnut", 0.005)
    for q in (-0.56, 0.56):
        for sx in (0.07, 0.43):
            cyl(0.013, 0.14, (-X + sx, F + 0.07, dz + q), "brass", 16, r2=0.018)
    for i in range(3):
        for s in (-1, 1):
            box(0.016, 0.225, 0.635, (-X + 0.488, F + 0.262 + i * 0.236, dz + s * 0.322), "walnut", 0.004)
            box(0.014, 0.01, 0.16, (-X + 0.51, F + 0.262 + i * 0.236, dz + s * 0.322), "brass", 0.004)
    scan("potted_plant_04", (-X + 0.22, F + 0.86, dz + 0.46), 0.3, 1.3)
    scan("ceramic_vase_01", (-X + 0.24, F + 0.86, dz - 0.44), 0, 0.75)
    R = (0, math.pi / 2, 0)
    cyl(0.36, 0.012, (-X + 0.016, F + 1.55, dz), "mirror", 72, euler=R)
    ring = [(-X + 0.02, F + 1.55 + 0.365 * math.sin(i / 24 * math.tau), dz + 0.365 * math.cos(i / 24 * math.tau)) for i in range(24)]
    tube(ring, 0.011, "brass", 12, closed=True, res=4)
    frame(1.0, 0.625, (1.15, F + 1.55, BACK + 0.02), 0, "walnut")
    scan("potted_plant_02", (0.0, F, BACK + 0.5), 0.6, 1.1, ratio={"potted_plant_02_dirt": 0.05})
    rug(1.7, 2.4, (-0.55, F + 0.002, -1.4))
    light("AREA", (-0.3, TOP2 - 0.02, -1.4), 24.0, (1, 0.8, 0.6), 1.6, (-0.3, 0, -1.4), 1.8)
    # balcony, with the book open on its table
    box(3.4, 0.08, 1.4, (DM, F - 0.05, BACK - 0.83), "deck")
    rail(F, BACK - 1.45)
    tx, tz = -1.22, BACK - 0.78
    cyl(0.33, 0.026, (tx, F + 0.6, tz), "walnut", 64, 0.008)
    cyl(0.018, 0.58, (tx, F + 0.3, tz), "black", 20)
    cyl(0.19, 0.018, (tx, F + 0.009, tz), "black", 48, 0.005)
    open_book((tx, F + 0.613, tz), 0.12)
    cyl(0.032, 0.085, (-0.99, F + 0.655, BACK - 0.94), "ceramic", 32, 0.006)
    lathe([(0, 0), (0.005, 0.006), (0.006, 0.014), (0.002, 0.03), (0, 0.033)], (-0.99, F + 0.703, BACK - 0.94), "led", 12)
    light("POINT", (-0.99, F + 0.74, BACK - 0.94), 6.4, (1, 0.6, 0.28), 0.015)
    scan("potted_plant_01", (-2.1, F - 0.01, BACK - 1.0), 2.4, 0.9, ratio=PLANT1)

def open_book(at, rot):
    bm = bmesh.new()
    lay = bm.loops.layers.uv.new("UVMap")
    n = 40
    rows = []
    for yy in (-0.145, 0.145):
        row = []
        for i in range(n + 1):
            x = (i / n - 0.5) * 0.44
            u = abs(x) / 0.22
            z = 0.012 + math.sin(min(1, u * 1.15) * math.pi) * 0.016 + 0.012 * (1 - u) * min(1, u * 8)
            row.append(bm.verts.new((x, yy, z)))
        rows.append(row)
    for i in range(n):
        f = bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
        for l, uv in zip(f.loops, ((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1))):
            l[lay].uv = uv
    finish(bm, "pages", "openbook", P(*at), rot, "lm", 180, uv=False).modifiers.clear()
    box(0.46, 0.008, 0.31, (at[0], at[1] + 0.004, at[2]), "rust", 0.002, rot, 1)
    box(0.43, 0.01, 0.28, (at[0], at[1] + 0.009, at[2]), "paper", 0, rot)

def dusk():
    """Evening outside: blue from above, the last orange through the doors."""
    w = bpy.data.worlds.new("dusk")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.16, 0.17, 0.36, 1)
    bg.inputs["Strength"].default_value = 0.35
    for y in (0, F):
        light("AREA", (DM, y + 1.5, BACK - 1.7), 68.0, (1, 0.5, 0.33), 2.6, (DM + 0.5, y + 0.6, 0), 2.2)
