"""The living room: TV wall, sofa, tables, cabinet, library, balcony."""
from common import *
from living_kit import *

WEAVE = "living-weave"

def build():
    # see-through in the bake too, so the light reaches the rug under the tables
    b = next(n for n in material("living-glass").node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Alpha"].default_value = MATS["living-glass"]["opacity"]
    # TV and the cabinet under it
    tv = (1.22, 1.4)
    box(1.53, 0.875, 0.035, (tv[0], tv[1], BACK + 0.045), "screen", 0.006)
    console(1.21, BACK + 0.24)
    frame(0.4, 0.52, (0.08, 1.58, BACK + 0.02), 0, "walnut", matt=1)
    lathe([(0, 0), (0.06, 0), (0.085, 0.05), (0.08, 0.12), (0.03, 0.17), (0.014, 0.19), (0.012, 0.26), (0, 0.26)], (0.6, 0.476, BACK + 0.26), "ceramic")
    shade_lamp((0.6, 0.7, BACK + 0.26), 0.13, 0.1, 0.17, 14)
    orchid((1.5, 0.476, BACK + 0.25))
    art_book((1.8, 0.476, BACK + 0.25), 0.2, 0.27, 0.03, "blue", 0.12)
    art_book((1.805, 0.506, BACK + 0.245), 0.17, 0.24, 0.024, "bone", -0.06)
    monstera((-0.03, 0, BACK + 0.4))
    hangings()

    sofa(-2.35, -2.4, 0.0)
    cz = -1.2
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
    tables()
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
    box(0.18, 0.03, 0.13, (-1.64, top + 0.015, 0.4), "walnut", 0.008, 0.5)
    scan("ceramic_vase_01", (-2.1, top, 1.5), 0, 0.8, ratio=0.35)
    frame(0.5, 0.68, (-X + 0.025, 1.72, 1.15), math.pi / 2, "walnut")

    library(X, -3.14, -0.8, 5, 0.385, 0.31, 0.09)

    # what bounces about the room, and the glow of the TV
    light("AREA", (-0.2, H - 0.03, 0.5), 44.0, (1, 0.8, 0.6), 1.6, (-0.2, 0, 0.5), 2.6)
    light("AREA", (tv[0], tv[1], BACK + 0.09), 5.0, (1, 0.62, 0.42), 1.4, (tv[0], tv[1], 0), 0.8)

    # balcony
    box(3.4, 0.06, 1.4, (DM, -0.04, BACK - 0.83), "deck")
    rail(0, BACK - 1.45)
    patio_chair((-1.05, 0, BACK - 0.78), 0.55)


def art_book(at, w, d, t, colour, rot=0):
    """Lying flat: coloured boards round the pages, spine toward -z."""
    x, y, z = at
    box(w - 0.008, t - 0.006, d - 0.01, (x, y + t / 2, z), "paper", 0, rot)
    for yy in (y + 0.0018, y + t - 0.0018):
        paint(box(w, 0.0035, d, (x, yy, z), "living-print", 0.001, rot, 1, "vc"), colour)
    s, c = math.sin(rot), math.cos(rot)
    k = w / 2 - 0.0015
    paint(box(0.0035, t, d, (x - k * c, y + t / 2, z + k * s), "living-print", 0.001, rot, 1, "vc"), colour)

def console(cx, cz):
    """Low walnut media unit: slatted doors at the ends, open shelves between."""
    w, d, y0, y1 = 1.48, 0.4, 0.15, 0.476
    front = cz + d / 2
    box(w, 0.026, d, (cx, y1 - 0.013, cz), "walnut", 0.006)
    box(w - 0.03, 0.022, d - 0.02, (cx, y0 + 0.011, cz), "walnut", 0.005)
    ym, h = (y0 + 0.022 + y1 - 0.026) / 2, y1 - 0.026 - y0 - 0.022
    for x in (-w / 2 + 0.012, -0.235, 0.235, w / 2 - 0.012):
        box(0.022, h, d - 0.02, (cx + x, ym, cz), "walnut", 0.003)
    box(w - 0.04, h, 0.01, (cx, ym, cz - d / 2 + 0.02), "walnut")
    box(0.448, 0.016, d - 0.06, (cx, ym - 0.012, cz - 0.01), "walnut", 0.003)
    for s in (-1, 1):
        x, dw = cx + s * 0.482, 0.468
        box(dw, h - 0.006, 0.012, (x, ym, front - 0.03), "black")
        for i in range(8):
            y = y0 + 0.022 + 0.0195 + i * (h - 0.039) / 7
            box(dw - 0.004, 0.024, 0.018, (x, y, front - 0.016), "walnut", 0.005, seg=2, euler=(-0.22, 0, 0))
        for q in (-1, 1):
            sweep([(cx + s * (w / 2 - 0.13), y0 + 0.004, cz + q * 0.13), (cx + s * (w / 2 - 0.08), 0.0, cz + q * 0.165)], lambda t: 0.019 - 0.008 * t, "walnut", 12, 3)
    # on the shelves
    yy = y0 + 0.022
    art_book((cx - 0.06, yy, cz + 0.02), 0.27, 0.2, 0.034, "ink", 0.03)
    art_book((cx - 0.05, yy + 0.034, cz + 0.02), 0.24, 0.18, 0.022, "red", -0.04)
    cube((cx + 0.155, yy, cz + 0.1), 0.057, 0.5)
    art_book((cx + 0.04, ym - 0.004, cz + 0.02), 0.26, 0.19, 0.026, "yellow", 0.02)
    art_book((cx + 0.045, ym + 0.022, cz + 0.02), 0.23, 0.18, 0.02, "white", 0.09)

def cube(at, a, rot):
    """The puzzle cube, stickers on every side you can see."""
    x, y, z = at
    paint(box(a, a, a, (x, y + a / 2, z), "living-print", 0.003, rot, 1, "vc"), "ink")
    h, e = a / 2, a / 2 + 0.0004
    c, s = math.cos(rot), math.sin(rot)
    def side(o, u, v, part):
        w = lambda p: (x + p[0] * c + p[2] * s, y + h + p[1], z - p[0] * s + p[2] * c)
        r, k = rect(part, 2), h * 0.95
        q = [w([o[i] * e + (u[i] * a_ + v[i] * b_) * k for i in range(3)]) for a_, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        shape(q, [(0, 1, 2, 3)], [inr(r, *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))], "living-print", 30)
    side((0, 0, 1), (1, 0, 0), (0, 1, 0), "cube0")
    side((1, 0, 0), (0, 0, -1), (0, 1, 0), "cube1")
    side((-1, 0, 0), (0, 0, 1), (0, 1, 0), "cube2")
    side((0, 1, 0), (1, 0, 0), (0, 0, -1), "cube1")

def orchid(at):
    """A pink moth orchid in a clear bottle on a black foot, on a red art book."""
    x, y, z = at
    art_book(at, 0.25, 0.3, 0.036, "red", -0.08)
    y += 0.036
    paint(turn([(0, 0), (0.05, 0), (0.054, 0.005), (0.052, 0.02), (0.034, 0.03), (0, 0.03)], (x, y, z), "living-print", 28), "ink")
    turn([(0.0, 0.031), (0.03, 0.032), (0.046, 0.05), (0.05, 0.075), (0.044, 0.105), (0.027, 0.13), (0.023, 0.15), (0.028, 0.162), (0.025, 0.162), (0.021, 0.15), (0.0, 0.034)], (x, y, z), "living-glass", 28)
    rr = random.Random(4)
    stems = [
        [(0.004, 0.04, 0), (0.0, 0.16, 0.0), (-0.02, 0.29, 0.0), (-0.09, 0.375, 0.02), (-0.18, 0.375, 0.05), (-0.235, 0.32, 0.07)],
        [(-0.004, 0.04, 0.004), (0.006, 0.17, 0.0), (0.03, 0.28, 0.01), (0.075, 0.335, 0.03), (0.135, 0.325, 0.06), (0.17, 0.27, 0.075)],
    ]
    for k, pts in enumerate(stems):
        pts = [(x + a, y + b, z + c) for a, b, c in pts]
        sweep(pts, lambda t: 0.0032 - 0.0014 * t, "living-print", 6, 22, part="stem")
        line = curve(pts, 40)
        for i in range(6 if k == 0 else 5):
            t = 0.5 + i * (0.09 if k == 0 else 0.1)
            p = line[min(39, int(t * 40))]
            s = -1 if i % 2 else 1
            at_ = p + Vector((s * 0.008, 0.016 * s - 0.01, 0.03))
            sweep([p, at_], 0.0014, "living-print", 5, 2, part="stem")
            bloom(at_, Vector((rr.uniform(-0.45, 0.3), rr.uniform(-0.15, 0.2), 1)), 0.043 - i * 0.0016, rr.uniform(-0.25, 0.25))
        for i in range(2):  # buds at the end
            p = line[-1] if i else line[-3]
            q = p + Vector((0.006 * (1 if k else -1), -0.012 - 0.008 * i, 0.004))
            paint(turn([(0, -0.009), (0.005, -0.005), (0.0062, 0.001), (0.004, 0.008), (0, 0.011)], q, "living-print", 8, axis=(0.3, 1, 0.2)), "plum")
    # a sprig of round grey-green leaves at the neck
    for i in range(9):
        a, up = 0.6 + i * 2.4, 0.17 + (i % 3) * 0.022
        c = Vector((x + math.cos(a) * 0.05, y + up, z + math.sin(a) * 0.045))
        sweep([(x, y + 0.13, z), c], 0.0014, "living-print", 5, 2, part="stem")
        petal(c, Vector((math.cos(a), 0.35, math.sin(a))), Vector((0.1, 0.9, 0.5)), 0.036, 0.034, "stem", 0.1)

def petal(at, out, face, length, width, part="petal", cup=0.18, nx=4, ny=5):
    """One petal, from its base outward."""
    o = Vector(out).normalized()
    n = (Vector(face) - o * Vector(face).dot(o)).normalized()
    s = o.cross(n)
    r = rect(part)
    verts, uvs = [], []
    for j in range(ny + 1):
        t = j / ny
        half = width / 2 * max(0.06, math.sin(math.pi * min(1, t ** 0.72 * 0.93 + 0.03)) ** 0.62)
        for i in range(nx + 1):
            a = 2 * i / nx - 1
            verts.append(Vector(at) + o * t * length + s * a * half + n * length * (cup * a * a * 0.6 + 0.12 * math.sin(t * 3) - cup * t * t))
            uvs.append(inr(r, 0.5 + a * 0.45, t))
    return shape(verts, grid(nx, ny), uvs, "living-print", name="petal")

def bloom(at, face, size, roll=0):
    n = Vector(face).normalized()
    u = (Vector((0, 1, 0)) - n * n.y).normalized()
    s = u.cross(n)
    way = lambda deg: u * math.cos(math.radians(deg) + roll) + s * math.sin(math.radians(deg) + roll)
    for deg in (0, 125, 235):
        petal(at, way(deg), n, size * 0.95, size * 0.66)
    for deg in (72, 288):
        petal(at + n * 0.003, way(deg), n, size * 1.06, size * 1.2, cup=0.12)
    c = Vector(at) + n * 0.005
    for deg, l in ((180, 0.55), (120, 0.34), (240, 0.34)):
        petal(c, way(deg) + n * 0.7, n, size * l, size * 0.36, "plum", -0.3, 2, 3)
    paint(turn([(0, -0.003), (0.0028, 0), (0, 0.004)], c + n * 0.003, "living-print", 6, axis=n), "white")

OUTLINE = [(-0.02, 0.012), (-0.13, 0.07), (-0.2, 0.2), (-0.18, 0.4), (-0.04, 0.53), (0.16, 0.575), (0.38, 0.53), (0.6, 0.41), (0.8, 0.23), (0.93, 0.08), (1.0, 0.0)]

def leaf(at, along, face, L, kind=0, seed=0, droop=0.24):
    """A monstera leaf with its slits and holes really cut. at is where the
    stalk meets it; along points to the tip."""
    rr = random.Random(seed * 31 + 7)
    a = Vector(along).normalized()
    n = (Vector(face) - a * Vector(face).dot(a)).normalized()
    b = n.cross(a)
    edge = curve([(p, q, 0) for p, q in OUTLINE], 60)
    N = 7
    ts = (0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.64, 0.78, 0.9, 0.97, 1.0)
    pick = lambda s: edge[int(s * 60)].lerp(edge[min(60, int(s * 60) + 1)], s * 60 % 1)
    verts, uvs, faces = [], [], []
    for side in (-1, 1):
        # the slits between fingers: where each starts, and whether it has a hole nearer the rib
        slit = [None] + [(rr.uniform(0.38, 0.62), rr.random() < 0.72, rr.uniform(0.2, 0.34)) for _ in range(N - 1)] + [None]
        def gap(k, t):
            if slit[k] is None:
                return 0
            t0, hole, wide = slit[k]
            g = wide * min(1, max(0, (t - t0) / 0.22)) ** 0.7 * (0.8 + 0.35 * t)
            if hole and 0.12 < t < 0.33:
                g = max(g, 0.3 if 0.18 < t < 0.27 else 0.22)
            return g / N / 2
        for f in range(N):
            base = len(verts)
            for t in ts:
                lo, hi = f / N + gap(f, t), (f + 1) / N - gap(f + 1, t)
                if t > 0.85:  # round the finger's end
                    q = ((t - 0.85) / 0.15) ** 2.4 * 0.24 * (hi - lo)
                    lo, hi = lo + q * (f > 0), hi - q
                for i in range(4):
                    k = i / 3
                    s = lo + (hi - lo) * k
                    o = Vector((0.8 * s ** 1.1, 0, 0))
                    m = pick(s)
                    c = (o + m) / 2 + Vector((-0.05 + 0.05 * s, 0.02, 0))
                    p = o * (1 - t) ** 2 + c * 2 * t * (1 - t) + m * t * t
                    x, y = p.x, p.y
                    rib = 1 - (2 * k - 1) ** 2
                    z = 0.16 * y - 0.62 * y * y + 0.016 * rib * min(1, t * 3) - droop * max(0, x) ** 2 - 0.05 * max(0, -x)
                    z += 0.012 * noise.noise(Vector((x * 5 + seed, y * 5, side)))
                    verts.append(Vector(at) + (a * x + b * y * side + n * z) * L)
                    uvs.append((0.25 + 0.5 * (kind % 2) + side * y * 0.42, min(0.985, 0.16 + (x) * 0.8)))
            g = grid(3, len(ts) - 1, base)
            faces += g if side > 0 else [tuple(reversed(q)) for q in g]
    return weld(shape(verts, faces, uvs, "living-leaf", name="leaf"), 2e-4)

def monstera(at):
    """The monstera: bent coir poles in a woven basket."""
    X0, _, Z0 = at
    R0, R1, H0 = 0.125, 0.162, 0.3
    # the basket: 32 stakes round, 16 courses, each over one and under the next
    rows, n = 33, 64
    verts, uvs = [], []
    r = rect("basket", 1)
    for j in range(rows):
        v = j / (rows - 1)
        for i in range(n + 1):
            w = i / n * math.tau
            over = math.cos(i / n * 16 * math.tau + (j // 2 % 2) * math.pi + 0.0)
            q = R0 + (R1 - R0) * v ** 0.85 + (0.0045 * over if j % 2 else -0.002)
            verts.append((X0 + q * math.cos(w), 0.006 + v * H0, Z0 + q * math.sin(w)))
            uvs.append(inr(r, i / n, v))
    weld(shape(verts, grid(n, rows - 1), uvs, "living-print", 50, name="basket"))
    for rr_, y in ((R1 + 0.001, H0 + 0.006), (R0 + 0.001, 0.008)):
        sweep([(X0 + rr_ * math.cos(i / 48 * math.tau), y, Z0 + rr_ * math.sin(i / 48 * math.tau)) for i in range(48)], 0.0075, "living-print", 7, closed=True, part="coir")
    turn([(R1 - 0.008, 0.0), (R1 - 0.016, -0.05), (0.0, -0.045)], (X0, H0, Z0), "living-print", 32, "soil")
    p = lambda x, y, z: (X0 + x, y, Z0 + z)
    poles = [
        ([p(0.02, 0.2, -0.01), p(0.015, 0.5, -0.02), p(0.05, 0.75, -0.03), p(0.055, 0.95, -0.02), p(0.03, 1.03, 0.0)], 0.02),
        ([p(-0.03, 0.2, 0.0), p(-0.09, 0.42, 0.01), p(-0.18, 0.62, 0.03), p(-0.27, 0.82, 0.05)], 0.021),
        ([p(0.05, 0.2, 0.0), p(0.09, 0.42, 0.0), p(0.16, 0.56, 0.01), p(0.17, 0.66, 0.02)], 0.019),
    ]
    for pts, q in poles:
        k = 46
        end = lambda t, q=q: q * (1 + 0.07 * math.sin(t * 150)) * (1 if t < 0.97 else math.sqrt(max(0.02, 1 - ((t - 0.97) / 0.031) ** 2)))
        sweep(pts, end, "living-print", 10, k, part="coir")
    # stalk from, leaf at, along, face, size, sheet half
    L = [
        ((0.05, 0.9, 0.0), (0.05, 1.08, 0.03), (0.25, -0.62, 0.5), (0.05, 0.55, 0.8), 0.27, 0),
        ((0.04, 0.72, 0.0), (0.03, 0.9, 0.12), (-0.12, -0.9, 0.35), (-0.05, 0.3, 0.95), 0.33, 0),
        ((-0.1, 0.45, 0.02), (-0.27, 0.66, 0.12), (-0.55, -0.8, 0.2), (-0.35, 0.3, 0.9), 0.3, 1),
        ((-0.05, 0.3, 0.02), (-0.2, 0.47, 0.17), (-0.35, -0.9, 0.2), (-0.15, 0.3, 0.95), 0.25, 1),
        ((0.06, 0.32, 0.02), (0.22, 0.5, 0.16), (0.75, -0.62, 0.15), (0.3, 0.5, 0.85), 0.24, 1),
        ((0.1, 0.45, 0.01), (0.21, 0.73, 0.08), (0.8, -0.35, 0.3), (0.2, 0.6, 0.75), 0.22, 0),
        ((-0.02, 0.5, 0.0), (-0.12, 0.79, 0.02), (-0.75, 0.05, 0.3), (-0.2, 0.7, 0.7), 0.2, 1),
        ((0.0, 0.3, 0.03), (0.02, 0.5, 0.2), (0.12, -0.85, 0.45), (0.05, 0.45, 0.9), 0.23, 0),
    ]
    for i, (s, b, al, fc, size, kind) in enumerate(L):
        s, b = Vector(p(*s)), Vector(p(*b))
        mid = (s + b) / 2 + Vector((0, 0.05, 0.02))
        leaf(b, al, fc, size * 1.12, kind, i)
        sweep([s, mid, b + Vector((0, 0.004, -0.004)), b + Vector(al).normalized() * size * 0.05], lambda t: 0.0052 - 0.002 * t, "living-print", 6, 12, part="stem")

def sofa(xb, z0, z1):
    """His reclining sofa: three seats, headrest rolls, fat piped arms."""
    arm, foot = 0.25, 0.04
    zs, sw = z0 + arm, (z1 - z0 - 2 * arm) / 3
    at = lambda pts: [(xb + x, y) for x, y in pts]
    seat = at([(0.3, 0.33), (0.3, 0.45), (0.45, 0.475), (0.7, 0.478), (0.88, 0.462), (0.965, 0.41), (0.98, 0.345), (0.94, 0.285), (0.84, 0.27), (0.55, 0.28)])
    front = at([(0.86, 0.09), (0.93, 0.075), (0.965, 0.12), (0.972, 0.2), (0.955, 0.275), (0.9, 0.3), (0.85, 0.27), (0.845, 0.18)])
    back = at([(0.2, 0.44), (0.33, 0.44), (0.42, 0.5), (0.425, 0.6), (0.375, 0.7), (0.345, 0.745), (0.365, 0.8), (0.355, 0.9), (0.31, 0.985), (0.22, 1.02), (0.13, 0.99), (0.1, 0.88), (0.12, 0.65)])
    for i in range(3):
        a, b = zs + i * sw + 0.003, zs + (i + 1) * sw - 0.003
        pad(front, a, b, WEAVE, 0.03, 0.008, seed=i, mid=4, n=30)
        pad(seat, a, b, WEAVE, 0.045, 0.02, seed=i + 3, n=40)
        pad(back, a, b, WEAVE, 0.05, 0.024, seed=i + 6, n=52, mid=7)
    side = at([(0.06, 0.05), (0.5, 0.045), (0.9, 0.05), (0.975, 0.09), (0.99, 0.3), (0.985, 0.5), (0.93, 0.6), (0.8, 0.63), (0.45, 0.635), (0.12, 0.63), (0.05, 0.58), (0.04, 0.3)])
    for s, (a, b) in enumerate(((z0, z0 + arm), (z1 - arm, z1))):
        pad(side, a, b, WEAVE, 0.05, 0.012, seed=s + 11, n=56, mid=4, caps=(0.85, 0.65, 0.42, 0.2))
    # the frame behind and beneath
    pad(at([(0.01, 0.06), (0.17, 0.06), (0.19, 0.5), (0.15, 0.9), (0.1, 0.945), (0.03, 0.93), (0.0, 0.8), (0.0, 0.4)]), z0 + 0.1, z1 - 0.1, WEAVE, 0.045, 0.004, False, seed=20, n=30, mid=10)
    box(0.8, 0.22, z1 - z0 - 2 * arm + 0.04, (xb + 0.46, 0.18, (z0 + z1) / 2), "black")
    for x in (0.12, 0.86):
        for z in (z0 + 0.12, z1 - 0.12):
            cyl(0.024, 0.06, (xb + x, 0.03, z), "black", 16)
    # his two cushions, one at each end
    lean = Vector((-0.42, 1, 0)).normalized()
    pillow((xb + 0.56, 0.685, z0 + arm + 0.24), lean + Vector((0, 0, -0.1)), (-0.12, -0.05, 1), 0.46, 0.46, 0.15, "cushion", 1)
    pillow((xb + 0.555, 0.685, z1 - arm - 0.25), (-0.14, -0.05, -1), lean + Vector((0, 0, 0.08)), 0.46, 0.46, 0.15, "cushion", 5)

def tables():
    """Two round glass tables on brass rods; the small one tucks into the gap
    in the large one's foot. The chessboard stands on the large one."""
    big, small = (-0.42, -0.8), (0.06, -1.22)
    aim = math.atan2(small[1] - big[1], small[0] - big[0])
    ground = 0.0155  # the pile of the rug
    for (x, z), R, top, sets, gap in ((big, 0.45, 0.4075, (62, 122, 180, 238, 298), 24), (small, 0.27, 0.33, (0, 72, 144, 216, 288), 0)):
        ring = lambda r, y, a: (x + r * math.cos(a), y, z + r * math.sin(a))
        turn([(0, -0.008), (R - 0.0075, -0.008), (R - 0.005, -0.006), (R - 0.005, -0.0015), (R - 0.0065, 0), (0, 0)], (x, top, z), "living-glass", 72, smooth=30)
        # the rim is an angle: a wall round the glass, and a lip under it
        turn([(R - 0.004, 0.0005), (R + 0.002, 0.0005), (R + 0.002, -0.022), (R - 0.016, -0.022), (R - 0.016, -0.009), (R - 0.004, -0.009), (R - 0.004, 0.0005)], (x, top, z), "brass", 72, smooth=30)
        rf = R - 0.009
        if gap:
            a0 = aim + math.radians(gap)
            sweep([ring(rf, ground + 0.008, a0 + (math.tau - 2 * math.radians(gap)) * i / 60) for i in range(61)], 0.009, "brass", 10)
        else:
            sweep([ring(rf, ground + 0.008, math.tau * i / 48) for i in range(48)], 0.008, "brass", 10, closed=True)
        for s in sets:
            for k in (-1, 0, 1):
                a = aim + math.radians(s) + k * 0.036 / R
                y0, y1 = ground + 0.008, top - 0.02
                cyl(0.0045, y1 - y0, ring(rf, (y0 + y1) / 2, a), "brass", 10)
    # a box of tissues on the small one
    tx, tz, a, y = small[0] + 0.05, small[1] - 0.04, 0.115, 0.33
    paint(box(a, 0.125, a, (tx, y + 0.0625, tz), "living-print", 0.002, 0.35, 1, "vc"), "tissue")
    for i in range(3):
        w = i * 2.1 + 0.4
        verts, uvs = [], []
        for j in range(9):
            t = j / 8
            for k in range(9):
                q = 2 * k / 8 - 1
                fold = 0.012 * math.sin(q * 7 + i * 2) * (0.3 + t)
                rad = q * (0.018 + 0.05 * t ** 0.8) * (1 - 0.25 * t * t)
                lift = 0.124 + 0.075 * t * (1 - 0.35 * abs(q) ** 1.6) + 0.006 * math.sin(q * 5 + i)* t
                out = fold + 0.028 * t * t * (1 if i else -0.4)
                verts.append((tx + rad * math.cos(w) - out * math.sin(w), y + lift, tz + rad * math.sin(w) + out * math.cos(w)))
                uvs.append(inr(rect("white"), k / 8, t))
        shape(verts, grid(8, 8), uvs, "living-print", name="tissue")

def hangings():
    """Grey curtains with a white sheer inside each, in place of the shell's."""
    for o in [o for o in bpy.data.objects if o.type == "MESH" and o.name.split(".")[0] == "curtain" and o["zone"] == "down"]:
        bpy.data.objects.remove(o)
    y0, y1 = 0.012, 2.48
    for grey, sheer, seed in (((DL - 0.32, DL - 0.01), (DL + 0.035, DL + 0.27), 3), ((DR + 0.0, DR + 0.3), (DR - 0.27, DR - 0.055), 8)):
        curtain(*grey, y0, y1, BACK + 0.125, "living-drape", 5, seed, 0.045)
        curtain(*sheer, y0, y1, BACK + 0.115, "living-sheer", 4, seed + 1, 0.032)

def patio_chair(at, rot):
    """A sling chair on the balcony."""
    c, s = math.cos(rot), math.sin(rot)
    w = lambda x, y, z: (at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c)
    sling = [(0.27, 0.40), (0.1, 0.375), (-0.12, 0.36), (-0.2, 0.42), (-0.27, 0.6), (-0.36, 0.88)]
    for q in (-0.27, 0.27):
        sweep([w(q, y, z) for z, y in sling], 0.011, "black", 8, 20)
        sweep([w(q * 1.06, 0.0, 0.27), w(q * 1.06, 0.3, 0.245), w(q * 1.06, 0.58, 0.22), w(q * 1.06, 0.61, 0.16), w(q * 1.06, 0.6, -0.1), w(q * 1.06, 0.585, -0.262)], 0.011, "black", 8, 22)
        sweep([w(q * 1.06, 0.0, -0.33), w(q * 1.06, 0.37, -0.12)], 0.011, "black", 8, 4)
    for y, z in ((0.36, 0.26), (0.36, -0.12), (0.88, -0.36)):
        sweep([w(-0.27, y, z), w(0.27, y, z)], 0.009, "black", 8, 3)
    line = curve([(0, y + 0.012, z) for z, y in sling], 18)
    verts = [w(-0.262 + 0.524 * i / 4, p.y - 0.018 * (1 - (i / 2 - 1) ** 2), p.z) for p in line for i in range(5)]
    shape(verts, grid(4, 18), [inr(rect("steel"), i / 4, j / 18) for j in range(19) for i in range(5)], "living-print", name="sling")
