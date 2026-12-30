"""What more than one room needs: the plan's numbers, and the pieces built from
them. The plan itself is in docs/HOUSE-PLAN.md, lib/house.ts and
components/home/scene.ts. Shared by every area, so change it with care."""
import json, math
import bpy
from mathutils import Vector
from kit import *

X, BACK, FRONT, H = 2.4, -3.2, 5.7, 2.65
HALL, STUB = 0.95, 0.3  # downstairs, the blue front hall is x > HALL, set off by a stub of wall this deep
FDOOR = (1.29, 2.15, 2.03)  # the front door: its two sides and its top
F, H2, BACK2 = 2.95, 2.5, 7.8
TOP2 = F + H2
SPLIT = 4.3  # the wall between the hall and the den
WELL = (1.48, 0.45, 3.35)
DL, DR, DT = -2.05, -0.38, 2.28
DM = (DL + DR) / 2
WINDOW = (1.55, F + 1.45, 0.95, 1.15)  # the den's: its middle, width and height, on z BACK2
WARM = (1.0, 0.79, 0.56)

def pierced(xs, ys, z0, z1, mat, floor=0):
    """A wall in one piece with a doorway in it. xs and ys are its edges and the
    doorway's: outer, doorway, doorway, outer; and bottom, top of doorway, top.
    Made of separate boxes, a line shows wherever two of them meet."""
    bm = bmesh.new()
    seen = {}
    def v(i, j, k):
        if (i, j, k) not in seen:
            seen[i, j, k] = bm.verts.new(P(xs[i], floor + ys[j], (z0, z1)[k]))
        return seen[i, j, k]
    solid = {(0, 0), (2, 0), (0, 1), (1, 1), (2, 1)}
    for i, j in solid:
        for k in (0, 1):
            bm.faces.new((v(i, j, k), v(i + 1, j, k), v(i + 1, j + 1, k), v(i, j + 1, k)))
        for (di, dj), (a, b) in (((-1, 0), ((0, 0), (0, 1))), ((1, 0), ((1, 0), (1, 1))), ((0, -1), ((0, 0), (1, 0))), ((0, 1), ((0, 1), (1, 1)))):
            if (i + di, j + dj) not in solid:
                p, q = (i + a[0], j + a[1]), (i + b[0], j + b[1])
                bm.faces.new((v(*p, 0), v(*q, 0), v(*q, 1), v(*p, 1)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, "wall", mat, (0, 0, 0), 0, "lm", 30)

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

def sliding_door(y):
    """The same downstairs, but the right-hand panel really slides, in front of the other."""
    z, h = BACK - 0.07, DT - 0.08
    for x in (DL + 0.02, DR - 0.02):
        box(0.04, DT, 0.1, (x, y + DT / 2, z), "black", 0.004)
    for yy in (0.02, DT - 0.02):
        box(DR - DL - 0.08, 0.04, 0.1, (DM, y + yy, z), "black", 0.004)
    def panel(x0, x1, z):
        for x in (x0 + 0.025, x1 - 0.025):
            box(0.05, h, 0.03, (x, y + DT / 2, z), "black", 0.004)
        for yy in (0.065, DT - 0.065):
            box(x1 - x0 - 0.1, 0.05, 0.03, ((x0 + x1) / 2, y + yy, z), "black", 0.004)
    panel(DL + 0.04, DM + 0.025, BACK - 0.095)
    with part("balcony"):
        panel(DM - 0.025, DR - 0.04, BACK - 0.05)
        box(0.018, 0.3, 0.03, (DM, y + 1.05, BACK - 0.022), "brass", 0.006)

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
        for s in (-1, 1):  # 3 mm between a pair
            box(0.018, row_h - 0.04, bw / 2 - 0.0115, (x_back - depth + 0.004, base + row_h / 2, z + s * (bw / 4 - 0.00425)), "walnut", 0.003)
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

PLANT1 = {"potted_plant_01_leaves": 0.3, "potted_plant_01_pebbles": 0.04}

def rail(y, z):
    tube([(DM - 1.7, y + 1.04, z), (DM + 1.7, y + 1.04, z)], 0.02, "black", 16)
    box(3.4, 0.02, 0.02, (DM, y + 0.08, z), "black")
    for i in range(29):
        cyl(0.006, 0.96, (DM - 1.68 + i * 0.12, y + 0.56, z), "black", 8)
