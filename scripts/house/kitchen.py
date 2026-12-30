"""The kitchen, at the front of the downstairs."""
from entrykitchen import *

RUN = 0.15  # where the cupboards along the front wall end
BAR = (-0.45, 0.35, 3.95)  # the peninsula's top: its two sides and its end
TOP = 0.93
COOK = (-1.21, -0.45)
UP0, UP1, DEEP = 1.42, 2.42, 0.34  # cupboards on the wall: bottom, top of the doors, depth
GAP = 0.002  # half the gap between two doors
EDGE = (0.0028, 2)  # how a door's edge is eased: radius and steps

def door_z(x0, x1, y0, y1, z, handle=None, at=None, L=0.16):
    """A door in a front that faces -z. handle is the side it is on, seen in x."""
    wood(x0 + GAP, x1 - GAP, y0 + GAP, y1 - GAP, z, z + 0.018, *EDGE)
    if handle == "flat":
        pull((x0 + x1) / 2, at, z, L, "x")
    elif handle:
        pull(x0 + 0.032 if handle < 0 else x1 - 0.032, at, z, L)

def door_x(z0, z1, y0, y1, x, handle=None, at=None, L=0.16, out=1):
    """The same in a front that faces +x, or -x."""
    wood(x - 0.018 if out > 0 else x, x if out > 0 else x + 0.018, y0 + GAP, y1 - GAP, z0 + GAP, z1 - GAP, *EDGE)
    if handle:
        pull(x, at, z0 + 0.032 if handle < 0 else z1 - 0.032, L, "y", (out, 0))

def flap(a0, a1, y0, y1, face, side=False):
    """A steel-framed flap with frosted glass, hinged at the top."""
    def bar(u0, u1, v0, v1, d0, d1, mat, r=0.0015, bake="vc"):
        return span(face - d1, face - d0, v0, v1, u0, u1, mat, r, bake=bake) if side else span(u0, u1, v0, v1, face + d0, face + d1, mat, r, bake=bake)
    a0, a1, y0, y1, w = a0 + GAP, a1 - GAP, y0 + GAP, y1 - GAP, 0.042
    bar(a0, a1, y1 - w, y1, 0, 0.02, "kitchen-steel")
    bar(a0, a1, y0, y0 + w, 0, 0.02, "kitchen-steel")
    bar(a0, a0 + w, y0 + w, y1 - w, 0, 0.02, "kitchen-steel")
    bar(a1 - w, a1, y0 + w, y1 - w, 0, 0.02, "kitchen-steel")
    paint(bar(a0 + w, a1 - w, y0 + w, y1 - w, 0.006, 0.012, "entry-paint", 0, "lm"), "frost")
    if side:
        pull(face, y0 + w / 2, (a0 + a1) / 2, 0.14, "z", (1, 0))
    else:
        pull((a0 + a1) / 2, y0 + w / 2, face, 0.14, "x")

def hollow(x0, x1, y0, y1, zf, zb, shelves, t=0.018):
    """A cupboard you can look into, its front edges just behind the door."""
    with part("inside"):
        for a, b in ((x0, x0 + t), (x1 - t, x1)):
            wood(a, b, y0, y1, zf, zb)
        for a, b in ((y0, y0 + t), (y1 - t, y1)):
            wood(x0 + t, x1 - t, a, b, zf, zb)
        wood(x0 + t, x1 - t, y0 + t, y1 - t, zb - 0.012, zb)
        for y in shelves:
            wood(x0 + t, x1 - t, y - t, y, zf + 0.03, zb - 0.012)
        light("AREA", ((x0 + x1) / 2, y1 - t - 0.004, zf + 0.045), 0.42 * (x1 - x0) / 0.36, (1, 0.86, 0.68), x1 - x0 - 0.08, ((x0 + x1) / 2, y0, zf + 0.16), 0.05)
        for y in shelves:
            light("AREA", ((x0 + x1) / 2, y - t - 0.003, zf + 0.05), 0.22 * (x1 - x0) / 0.36, (1, 0.86, 0.68), x1 - x0 - 0.08, ((x0 + x1) / 2, y - 1, zf + 0.14), 0.03)

def glass_(at, r=0.032, h=0.1, colour="frost"):
    paint(lathe([(0, 0.004), (r * 0.8, 0.004), (r, h), (r - 0.002, h), (r * 0.8 - 0.002, 0.01), (0, 0.01)], at, "kitchen-gloss", 24), colour)

def plates(at, r, n, colour="white"):
    for i in range(n):
        paint(lathe([(0, 0.002), (r * 0.6, 0.002), (r, 0.012), (r, 0.0145), (r * 0.6, 0.006), (0, 0.006)], (at[0], at[1] + i * 0.0085, at[2]), "kitchen-gloss", 32), colour)

def bowl(at, r, h, colour):
    paint(lathe([(0, 0), (r * 0.45, 0), (r * 0.5, 0.004), (r * 0.85, h * 0.5), (r, h), (r - 0.004, h), (r * 0.82, h * 0.52), (r * 0.45, 0.01), (0, 0.008)], at, "kitchen-gloss", 28), colour)

def wall_cupboards():
    z = FRONT - DEEP
    c0, c1 = COOK
    mid = (c0 + c1) / 2
    side = -X + DEEP  # the front of the short return along the side wall
    # carcasses, then the doors on them; a plain board closes the gap to the ceiling
    in_ = z + 0.0185
    hollow(c1, RUN, UP0, UP1, in_, FRONT, (1.76, 2.1))
    wood(c1, RUN, UP1, H, in_, FRONT)
    wood(c0, c1, 1.835, H, z + 0.0185, FRONT)
    e = side + 0.13
    w = (c0 - e) / 4
    wood(side - 0.02, c0 - 2 * w, UP0 + 0.03, H, in_, FRONT)
    wood(c0 - 2 * w, c0, UP0 + 0.03, 1.8, in_, FRONT)
    wood(c0 - 2 * w, c0, UP1, H, in_, FRONT)
    hollow(c0 - 2 * w, c0, 1.8, UP1, in_, FRONT, (2.11,))
    with part("inside"):  # crockery in the tall one, glasses in the pair
        t = 0.018
        plates((-0.3, UP0 + t, z + 0.17), 0.125, 8); plates((0.0, UP0 + t, z + 0.17), 0.095, 7, "cream")
        for i, (x, c) in enumerate(((-0.35, "white"), (-0.24, "navy"), (-0.13, "white"), (-0.02, "red"), (0.08, "white"))):
            mug((x, 1.76, z + 0.13 + 0.03 * (i % 2)), 1.2 + i * 0.5)
            bowl((x + 0.01, 2.1, z + 0.17), 0.05, 0.045, c)
        for i in range(8):
            glass_((c0 - 0.06 - (i % 4) * 0.08, 1.818 + (0.292 if i > 3 else 0), z + 0.12 + 0.05 * (i % 2)), 0.031, 0.1 if i < 4 else 0.13, ("navy", "frost", "orange", "leaf")[i % 4] if i < 4 else "frost")
    with part("cup-tall"):
        door_z(c1, RUN, UP0, UP1, z, -1, UP0 + 0.13)
    door_z(mid, c1, 1.835, UP1, z, -1, 1.96)
    door_z(c0, mid, 1.835, UP1, z, 1, 1.96)
    for i, name in enumerate(("cup-right", "cup-left", "", "")):
        with part(name):
            door_z(c0 - (i + 1) * w, c0 - i * w, 1.8, UP1, z, 1 if i % 2 else -1, 1.93)
    for i in range(2):
        flap(c0 - (i + 1) * 2 * w, c0 - i * 2 * w, UP0 + 0.03, 1.8, z)
    door_z(side + 0.001, e, UP0 + 0.03, UP1, z, 1, UP0 + 0.16)
    wood(side, RUN, UP1 + GAP, H, z - 0.001, z + 0.0185)
    # the return: a pair over a flap, then the deep pair over the fridge
    f0, f1 = 4.18, 4.945
    wood(-X, side - 0.0185, UP0 + 0.03, H, f1, z + 0.02)
    m = (f1 + z) / 2
    door_x(f1, m, 1.8, UP1, side, 1, 1.93)
    door_x(m, z, 1.8, UP1, side, -1, 1.93)
    flap(f1, z, UP0 + 0.03, 1.8, side, True)
    wood(side - 0.0185, side + 0.001, UP1 + GAP, H, f1, z)
    deep = -1.78
    wood(-X, deep - 0.0185, 1.84, H, f0, f1)
    door_x(f0, (f0 + f1) / 2, 1.84, UP1, deep, 1, 1.97)
    door_x((f0 + f1) / 2, f1, 1.84, UP1, deep, -1, 1.97)
    wood(deep - 0.0185, deep + 0.001, UP1 + GAP, H, f0, f1)
    wood(-X, deep + 0.002, 0, H, f0 - 0.022, f0 - 0.002)  # the end panel beside the fridge
    box(1.0, 0.005, 0.012, (-1.72, UP0 + 0.026, FRONT - 0.24), "led")

def splashback():
    """Split stone in courses: every piece its own depth, its face left rough."""
    def wall(length, put, seed):
        rr = random.Random(seed)
        bm = bmesh.new()
        lay = bm.loops.layers.uv.new("UVMap")
        t = MATS["kitchen-splash"]["tile"]
        y = TOP
        while y < UP0 + 0.028:
            h = min(rr.choice((0.024, 0.032, 0.04, 0.05)), UP0 + 0.03 - y)
            if h < 0.008:
                break
            a = -rr.random() * 0.1
            while a < length:
                L = rr.uniform(0.07, 0.2)
                b = min(a + L, length)
                a0 = max(a, 0)
                a += L
                if b - a0 < 0.006:
                    continue
                n = max(2, round((b - a0) / 0.048))
                d, ou, ov = rr.uniform(0.008, 0.017), rr.random() * 5, rr.random() * 5
                grid = []
                for j in range(5):
                    v = (0, 0, 0.5, 1, 1)[j]
                    row = []
                    for i in range(n + 3):
                        u = min(max(i - 1, 0), n) / n
                        out = i in (0, n + 2) or j in (0, 4)
                        aa = a0 + 0.0006 + (b - a0 - 0.0012) * u + (0 if u in (0, 1) else rr.uniform(-0.004, 0.004))
                        dd = 0.0 if out else d + rr.uniform(-0.0035, 0.004)
                        row.append((bm.verts.new(P(*put(aa, y + 0.0006 + (h - 0.0012) * v, dd))), aa, h * v))
                    grid.append(row)
                for j in range(4):
                    for i in range(n + 2):
                        if i in (0, n + 1) and j in (0, 3):
                            continue
                        q = (grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i])
                        f = bm.faces.new([k[0] for k in q])
                        for l, k in zip(f.loops, q):
                            l[lay].uv = (k[1] / t + ou, k[2] / t + ov)
            y += h
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
        finish(bm, "splash", "kitchen-splash", (0, 0, 0), 0, "vc", 22, uv=False)
    wall(RUN + X, lambda a, y, d: (RUN - a, y, FRONT - 0.002 - d), 5)
    wall(0.3, lambda a, y, d: (-X + 0.002 + d, y, FRONT - a), 9)
    span(RUN, RUN + 0.012, TOP, UP0, FRONT - 0.022, FRONT, "trim", 0.002)
    plate_switch((-0.06, 1.14, FRONT - 0.022))
    plate_switch((-0.2, 1.14, FRONT - 0.022), 0, "switch")
    plate_switch((-1.36, 1.19, FRONT - 0.022))

SINK = (-2.29, -1.86, 5.17, 5.5)

def counters():
    b0, b1, bz = BAR
    c0, c1 = COOK
    back, front = FRONT, 5.06
    ell = outline([(c1, back, 0), (c1, front, 0.012), (b0, bz, 0.11), (b1, bz, 0.11), (b1, back, 0)], 8) if c1 != b0 else \
        outline([(b0, back, 0), (b0, bz, 0.11), (b1, bz, 0.11), (b1, back, 0)], 10)
    sheet(ell, 0.035, (0, TOP - 0.035, 0), "kitchen-counter", 0.007, seg=3)
    s = SINK
    hole = outline([(s[0], s[2], 0.04), (s[1], s[2], 0.04), (s[1], s[3], 0.04), (s[0], s[3], 0.04)], 5)
    sheet([(-X, back), (-X, front), (c0, front), (c0, back)], 0.035, (0, TOP - 0.035, 0), "kitchen-counter", 0.005, hole=hole, seg=2)
    # cupboards under the corner and the peninsula; it hangs over where the stools are
    x0, x1, z0, h = -0.43, 0.13, 4.03, TOP - 0.036
    wood(x0 + 0.02, x1 - 0.0185, 0.1, h, z0 + 0.0185, FRONT)
    span(x0 + 0.06, x1 - 0.03, 0.002, 0.1, z0 + 0.05, FRONT, "kitchen-steel", 0.002)
    n = 3
    for i in range(n):  # panels on the stool side
        w = (FRONT - z0) / n
        door_x(z0 + i * w, z0 + (i + 1) * w, 0.1, h, x1, out=1)
    door_z(x0, x1 - 0.0185, 0.1, h, z0)
    w = (5.05 - z0 - 0.0185) / 2
    for i in range(2):
        door_x(z0 + 0.0185 + i * w, z0 + 0.0185 + (i + 1) * w, 0.1, h, x0, -1 if i else 1, 0.72, out=-1)
    # under the sink
    z = 5.085
    wood(-X, -1.812, 0.1, h, z + 0.0185, FRONT - 0.36)
    door_z(-X + 0.001, -2.106, 0.1, h, z, 1, 0.72)
    door_z(-2.106, -1.812, 0.1, h, z, -1, 0.72)
    span(-X, -1.215, 0.002, 0.1, z + 0.06, z + 0.08, "kitchen-steel", 0)

def sink():
    a, b, c, d = SINK
    def ring(o, y, r):
        return [(x, y, z) for x, z in outline([(a - o, c - o, r), (b + o, c - o, r), (b + o, d + o, r), (a - o, d + o, r)], 5)]
    y = TOP
    m = ((a + b) / 2, y - 0.1665, (c + d) / 2)
    o = ring_mesh([ring(0.018, y, 0.05), ring(0.017, y + 0.003, 0.05), ring(0.002, y + 0.0035, 0.042), ring(-0.004, y - 0.003, 0.038), ring(-0.008, y - 0.13, 0.04),
               ring(-0.02, y - 0.155, 0.045), ring(-0.05, y - 0.163, 0.05), ring(-0.14, y - 0.166, 0.012), [m] * len(ring(0, 0, 0.012))], "kitchen-steel", "sink", caps=False, smooth=60)
    if sum(p.normal.z * p.area for p in o.data.polygons) < 0:  # you look down into it
        o.data.flip_normals()
    # spring tap: a post, a sprung arch over the bowl and a spray head
    x, z = -2.075, 5.565
    lathe([(0, 0), (0.027, 0), (0.027, 0.006), (0.021, 0.012), (0.0185, 0.075), (0.0185, 0.1), (0.013, 0.106), (0, 0.106)], (x, y, z), "kitchen-steel", 20)
    sweep([(x, y + 0.1, z), (x, y + 0.27, z)], 0.0085, "kitchen-steel", 12)
    pts = [(x, y + 0.2, z)] + [(x, y + 0.355 + 0.085 * math.sin(t), z - 0.085 + 0.085 * math.cos(t)) for t in (i / 8 * math.pi for i in range(9))] + [(x, y + 0.27, z - 0.17)]
    path = smooth_path(pts, 12)
    sweep(path, [0.0105 + 0.0028 * (1 if i % 2 else -1) for i in range(len(path))], "mirror", 9)
    lathe([(0, 0), (0.0165, 0), (0.019, 0.012), (0.0165, 0.05), (0.013, 0.085), (0.0115, 0.1), (0, 0.1)], (x, y + 0.17, z - 0.17), "kitchen-steel", 20)
    sweep([(x, y + 0.235, z), (x, y + 0.235, z - 0.155)], 0.005, "kitchen-steel", 10)
    lathe([(0.0165, -0.007), (0.0205, -0.007), (0.0205, 0.007), (0.0165, 0.007)], (x, y + 0.235, z - 0.17), "kitchen-steel", 20)
    sweep([(x - 0.016, y + 0.06, z), (x - 0.034, y + 0.064, z), (x - 0.085, y + 0.086, z - 0.012)], [0.009, 0.0065, 0.0045], "kitchen-steel", 10)
    # soap, no label
    sx, sz = -1.79, 5.58
    paint(lathe([(0, 0), (0.026, 0), (0.029, 0.004), (0.029, 0.1), (0.022, 0.116), (0.011, 0.121), (0.011, 0.132), (0, 0.132)], (sx, y, sz), "kitchen-gloss", 24), "frost")
    paint(lathe([(0, 0.13), (0.013, 0.13), (0.013, 0.143), (0.004, 0.145), (0.004, 0.165), (0.009, 0.166), (0.009, 0.174), (0, 0.175)], (sx, y, sz), "kitchen-gloss", 16), "white")
    paint(sweep([(sx, y + 0.17, sz), (sx + 0.012, y + 0.17, sz - 0.02), (sx + 0.018, y + 0.164, sz - 0.032)], 0.0042, "kitchen-gloss", 8), "white")

def arc(x0, x1, y0, y1, z, bulge, back, mat, ext=(0, 0), bake="lm", bevel=0.003):
    """A front that bows out towards -z, cut from a wider bow if ext says so."""
    lo, hi = x0 - ext[0], x1 + ext[1]
    f = lambda x: z - bulge * (1 - ((2 * x - lo - hi) / (hi - lo)) ** 2)
    pts = [(x0 + (x1 - x0) * i / 14, f(x0 + (x1 - x0) * i / 14)) for i in range(15)]
    return sheet(pts + [(x1, back), (x0, back)], y1 - y0, (0, y0, 0), mat, bevel, bake=bake)

def cooker():
    c0, c1 = COOK[0] + 0.003, COOK[1] - 0.003
    x = (c0 + c1) / 2
    a, b, y0, y1, zf, zb = x - 0.285, x + 0.285, 0.32, 0.715, 5.1025, FRONT - 0.03
    with part("inside"):  # round the oven, and what is in it
        span(c0, c1, 0.05, y0, zf, zb, "black", 0); span(c0, c1, y1, 0.9, zf, zb, "black", 0)
        span(c0, a, y0, y1, zf, zb, "black", 0); span(b, c1, y0, y1, zf, zb, "black", 0)
        span(a, b, y0, y1, 5.6, zb, "black", 0)
        i = 0.004
        for s in ((a, a + i, y0, y1), (b - i, b, y0, y1), (a, b, y0, y0 + i), (a, b, y1 - i, y1)):
            span(*s, zf + 0.004, 5.6, "kitchen-enamel", 0)
        span(a, b, y0, y1, 5.592, 5.6, "kitchen-enamel", 0)
        for y in (0.42, 0.6):
            for k in range(13):
                sweep([(a + 0.02 + k * (b - a - 0.04) / 12, y, zf + 0.03), (a + 0.02 + k * (b - a - 0.04) / 12, y, 5.585)], 0.0018, "kitchen-steel", 6)
            for zz in (zf + 0.03, 5.585):
                sweep([(a + 0.006, y, zz), (b - 0.006, y, zz)], 0.003, "kitchen-steel", 6)
        span(x - 0.2, x + 0.2, 0.424, 0.434, 5.16, 5.5, "black", 0.004, bake="vc")
        # a loaf, for the fondue: scored across the top
        crumb = lambda d: 1 + 0.05 * math.sin(d.x * 26) * max(0, d.y) - 0.35 * max(0, -d.y - 0.3)
        blob((x, 0.478, 5.31), (0.15, 0.058, 0.068), "spoon", n=44, m=22, shape=crumb)
        light("AREA", (x, y1 - 0.012, 5.2), 1.5, (1, 0.72, 0.42), 0.4, (x, 0.4, 5.34), 0.08)
    # hob, with a raised lip
    span(c0, c1, 0.9, TOP - 0.004, 5.068, FRONT - 0.08, "screen", 0.006, 3)
    # sloping panel and its four knobs
    box(c1 - c0, 0.112, 0.03, (x, 0.842, 5.078), "kitchen-steel", 0.005, seg=2, euler=(0.16, 0, 0))
    for dx in (-0.285, -0.2, 0.2, 0.285):
        k = [disc(0.0225, 0.007, (0, 0, 0), "black", 20), disc(0.0185, 0.021, (0, 0, 0), "black", 20, 0.003), box(0.008, 0.034, 0.012, (0, 0, 0), "black", 0.003, seg=2, bake="vc")]
        for o, dz in zip(k, (0.0035, 0.015, 0.027)):
            o.location = (0, 0, dz)
            if o is k[2]:
                o.rotation_euler = (math.pi / 2, 0, 0)
            o.matrix_basis = Matrix.Translation(P(x + dx, 0.842, 5.062)) @ Matrix.Rotation(-math.pi / 2 - 0.16, 4, "X") @ Matrix.LocRotScale(o.location, o.rotation_euler, None)
    # oven door: window and a bowed bar
    state["part"] = "oven"
    arc(c0 + 0.002, c1 - 0.002, 0.265, 0.775, 5.075, 0.008, 5.1, "kitchen-steel")
    span(x - 0.27, x + 0.27, 0.335, 0.7, 5.099, 5.112, "kitchen-enamel", 0.004)
    arc(x - 0.23, x + 0.23, 0.36, 0.62, 5.0745, 0.0085, 5.09, "screen", (0.147, 0.147), bevel=0.002)
    bow = [(x + dx, 0.725, z) for dx, z in ((-0.345, 5.074), (-0.34, 5.045), (-0.3, 5.026), (-0.15, 5.014), (0, 5.01), (0.15, 5.014), (0.3, 5.026), (0.34, 5.045), (0.345, 5.074))]
    sweep(smooth_path(bow, 5), 0.0125, "kitchen-steel", 12)
    state["part"] = ""
    arc(c0 + 0.002, c1 - 0.002, 0.07, 0.255, 5.075, 0.008, 5.1, "kitchen-steel")
    # the panel at the back: arched, a black foot under it
    top = [(c1 - 0.004 - (c1 - c0 - 0.008) * i / 16, 1.115 + 0.055 * (1 - (i / 8 - 1) ** 2)) for i in range(17)]
    span(c0 + 0.004, c1 - 0.004, TOP - 0.01, 1.0, 5.622, 5.675, "black", 0.003)
    sheet([(c0 + 0.004, 0.995), (c1 - 0.004, 0.995)] + top, 0.05, (0, 0, 5.62), "kitchen-steel", 0.007, stand=True, seg=3)
    sheet(outline([(x - 0.125, 1.045, 0.008), (x + 0.125, 1.045, 0.008), (x + 0.115, 1.13, 0.012), (x - 0.115, 1.13, 0.012)], 4), 0.004, (0, 0, 5.6175), "screen", 0.001, stand=True)
    # burners and cast-iron grates
    for sx in (-1, 1):
        gx = x + sx * 0.183
        for gz in (5.2, 5.455):
            disc(0.052, 0.008, (gx, TOP, gz), "kitchen-steel", 20)
            disc(0.036, 0.011, (gx, TOP + 0.009, gz), "black", 24, 0.003)
        y = TOP + 0.032
        bar = lambda w, d, px, pz, yy=y: box(w, 0.011, d, (px, yy, pz), "black", 0.003, seg=1, bake="vc")
        for e in (-0.168, 0.168):
            bar(0.011, 0.49, gx + e, 5.328)
        for pz in (5.083, 5.328, 5.573):
            bar(0.34, 0.011, gx, pz)
        for gz in (5.2, 5.455):
            for s in (-1, 1):
                bar(0.13, 0.009, gx + s * 0.1, gz)
                bar(0.009, 0.085, gx, gz + s * 0.077)
        for e in (-0.168, 0.168):
            for pz in (5.09, 5.328, 5.566):
                box(0.012, 0.036, 0.012, (gx + e, TOP + 0.012, pz), "black", 0.002, seg=1, bake="vc")

def microwave():
    c0, c1 = COOK[0] + 0.003, COOK[1] - 0.003
    y0, y1, z = 1.425, 1.832, 5.345
    L = c1 - c0
    cut = c0 + 0.155  # the door stops here, the buttons begin
    a, b, lo, hi, zf, zb = cut + 0.05, c1 - 0.03, y0 + 0.04, y1 - 0.05, z + 0.022, 5.62
    span(c0, a, y0, y1, z + 0.022, FRONT, "black", 0)
    with part("inside"):
        span(b, c1, y0, y1, zf, FRONT, "black", 0); span(a, b, y0, lo, zf, FRONT, "black", 0)
        span(a, b, hi, y1, zf, FRONT, "black", 0); span(a, b, lo, hi, zb, FRONT, "black", 0)
        i = 0.004
        for s in ((a, a + i, lo, hi), (b - i, b, lo, hi), (a, b, lo, lo + i), (a, b, hi - i, hi)):
            span(*s, zf + 0.004, zb, "kitchen-liner", 0)
        span(a, b, lo, hi, zb - 0.006, zb, "kitchen-liner", 0)
        m = (a + b) / 2
        lathe([(0, 0.006), (0.125, 0.006), (0.13, 0.012), (0.127, 0.013), (0, 0.01)], (m, lo + 0.004, 5.49), "kitchen-shelf", 40)
        bowl((m, lo + 0.018, 5.49), 0.07, 0.055, "navy")
        paint(lathe([(0, 0.05), (0.04, 0.049), (0.062, 0.044)], (m, lo + 0.018, 5.49), "kitchen-gloss", 28), "orange")
        light("AREA", (m, hi - 0.008, 5.46), 0.7, (1, 0.88, 0.7), 0.3, (m, lo, 5.49), 0.12)
    state["part"] = "microwave"
    arc(cut + 0.001, c1, y0 + 0.004, y1, z, 0.026, z + 0.02, "kitchen-steel", (cut - c0, 0))
    state["part"] = ""
    arc(c0, cut - 0.001, y0 + 0.004, y1, z, 0.026, z + 0.02, "kitchen-steel", (0, c1 - cut))
    state["part"] = "microwave"
    arc(cut + 0.075, c1 - 0.05, y0 + 0.055, y1 - 0.075, z - 0.0015, 0.026, z + 0.01, "screen", (cut + 0.075 - c0, 0.05), bevel=0.001)
    state["part"] = ""
    arc(c0 + 0.02, cut - 0.012, y0 + 0.055, y1 - 0.075, z - 0.0015, 0.026, z + 0.01, "screen", (0.02, c1 - cut + 0.012), bevel=0.001)
    state["part"] = "microwave"
    hx = cut + 0.034
    hz = z - 0.026 * (1 - ((2 * hx - c0 - c1) / L) ** 2)
    sweep(smooth_path([(hx, y0 + 0.05, hz + 0.004), (hx, y0 + 0.062, hz - 0.018), (hx, y0 + 0.11, hz - 0.034), (hx, (y0 + y1) / 2 - 0.01, hz - 0.042), (hx, y1 - 0.13, hz - 0.034), (hx, y1 - 0.082, hz - 0.018), (hx, y1 - 0.07, hz + 0.004)], 5), 0.0115, "kitchen-steel", 12)
    state["part"] = ""

def dishwasher():
    a, b = -1.808, -1.214
    span(a, b, 0.1, TOP - 0.037, 5.1, FRONT - 0.05, "black", 0)
    span(a, b, 0.105, 0.775, 5.075, 5.11, "kitchen-steel", 0.005, 2)
    span(a, b, 0.78, TOP - 0.038, 5.068, 5.11, "black", 0.006, 3)
    span(a + 0.16, b - 0.16, 0.8, 0.83, 5.0665, 5.08, "screen", 0.004, 2)  # the grip, let in

def fridge():
    x0, z0, z1 = -X + 0.02, 4.185, 4.935
    larder(x0, -1.745, z0 + 0.004, z1 - 0.004)
    def door(y0, y1):  # a slight bow, rounded at the edges
        n, face = 12, -1.672
        c, h = (z0 + z1) / 2, (z1 - z0) / 2
        pts = []
        r = 0.022
        for i in range(5):  # round the near edge, along the bow, round the far one
            a = math.pi / 2 * i / 5
            pts.append((face - r + r * math.sin(a), z0 + r - r * math.cos(a)))
        pts += [(face + 0.016 * (1 - (i / 6 - 1) ** 2), c + (h - r) * (i / 6 - 1)) for i in range(n + 1)]
        pts += [(a, 2 * c - b) for a, b in pts[4::-1]]
        sheet(pts + [(-1.74, z1), (-1.74, z0)], y1 - y0, (0, y0, 0), "kitchen-steel", 0.006, seg=3)
    def lining(y0, y1, bins):  # the seal, the white inner skin and its racks
        a, b = z0 + 0.05, z1 - 0.05
        for s in ((y0 - 0.025, y0 - 0.005, a - 0.025, b + 0.025), (y1 + 0.005, y1 + 0.025, a - 0.025, b + 0.025),
                  (y0 - 0.005, y1 + 0.005, a - 0.025, a - 0.005), (y0 - 0.005, y1 + 0.005, b + 0.005, b + 0.025)):
            span(-1.7475, -1.739, *s, "kitchen-seat", 0)
        span(-1.772, -1.7395, y0 + 0.02, y1 - 0.02, a + 0.015, b - 0.015, "kitchen-liner", 0.008, 2)
        for y in bins:
            span(-1.862, -1.77, y, y + 0.007, a + 0.03, b - 0.03, "kitchen-liner", 0.002)
            span(-1.865, -1.86, y, y + 0.06, a + 0.03, b - 0.03, "kitchen-shelf", 0.001)
            for zz in (a + 0.03, b - 0.036):
                span(-1.862, -1.77, y, y + 0.06, zz, zz + 0.006, "kitchen-liner", 0.002)
    with part("fridge"):
        door(0.06, 1.165)
        lining(0.1, 1.135, (0.17, 0.5, 0.82))
        x = -1.815
        for i, (z, r, h, c, cap) in enumerate(((4.33, 0.036, 0.25, "white", "navy"), (4.42, 0.034, 0.27, "orange", "white"), (4.52, 0.034, 0.24, "leaf", "ink"), (4.62, 0.036, 0.26, "frost", "red"))):
            flask((x, 0.177, z), r, h, c, cap)
        for z, r, h, c, cap in ((4.33, 0.03, 0.15, "mustard", "ink"), (4.41, 0.028, 0.17, "red", "white"), (4.5, 0.032, 0.11, "leaf", "white"), (4.6, 0.03, 0.13, "coffee", "mustard"), (4.7, 0.03, 0.12, "cheese", "red")):
            flask((x, 0.507, z), r, h, c, cap)
        for z, c in ((4.36, "cheese"), (4.5, "cream"), (4.64, "frost")):
            paint(span(x - 0.03, x + 0.03, 0.828, 0.868, z - 0.05, z + 0.05, "entry-paint", 0.004, 2, "vc"), c)
    with part("freezer"):
        door(1.198, 1.785)
        lining(1.225, 1.72, (1.29,))
        for z, c in ((4.36, "leaf"), (4.5, "navy"), (4.65, "red")):
            paint(span(-1.845, -1.795, 1.298, 1.43, z - 0.055, z + 0.055, "entry-paint", 0.008, 2, "vc"), c)
    span(-1.74, -1.685, 1.166, 1.197, z0 + 0.012, z1 - 0.012, "kitchen-seat", 0.002)  # the dark gap between them
    for z in (z0 + 0.06, z1 - 0.06):
        cyl(0.02, 0.03, (-1.8, 0.017, z), "black", 16)

def flask(at, r, h, colour, cap):
    """A plain bottle or jar, no label: straight, or with a neck if it is tall."""
    x, y, z = at
    neck = r * 0.45 if h > 0.2 else r * 0.9
    paint(lathe([(0, 0), (r - 0.003, 0), (r, 0.003), (r, h * 0.62), (neck, h * 0.84), (neck, h * 0.92), (0, h * 0.92)], at, "kitchen-gloss", 22), colour)
    paint(lathe([(neck + 0.003, h * 0.9), (neck + 0.003, h - 0.002), (neck + 0.001, h), (0, h)], at, "kitchen-gloss", 18), cap)

def larder(x0, x1, z0, z1):
    """The fridge and freezer behind their doors, and what is kept there."""
    a, b = z0 + 0.046, z1 - 0.046
    with part("inside"):
        k = 0.01
        for s in ((x0, x0 + k, 0.03, 1.765, z0, z1), (x0 + k, x1, 0.03, 1.765, z0, z0 + k), (x0 + k, x1, 0.03, 1.765, z1 - k, z1),
                  (x0 + k, x1, 1.755, 1.765, z0 + k, z1 - k), (x0 + k, x1, 0.03, 0.04, z0 + k, z1 - k)):
            span(*s, "black", 0)
        white = lambda *s: span(*s, "kitchen-liner", 0)
        white(x0 + k, x1, 0.04, 1.755, z0 + k, a); white(x0 + k, x1, 0.04, 1.755, b, z1 - k)
        white(x0 + k, x1, 0.04, 0.1, a, b); white(x0 + k, x1, 1.135, 1.225, a, b); white(x0 + k, x1, 1.72, 1.755, a, b)
        white(x0 + k, x0 + 0.05, 0.1, 1.135, a, b); white(x0 + k, x0 + 0.05, 1.225, 1.72, a, b)
        back, edge = x0 + 0.051, -1.885
        shelf = lambda y: (span(back, edge - 0.006, y - 0.006, y, a + 0.002, b - 0.002, "kitchen-shelf", 0), span(edge - 0.006, edge, y - 0.01, y + 0.004, a + 0.002, b - 0.002, "kitchen-steel", 0.001, bake="vc"))
        for y in (0.385, 0.63, 0.88):
            shelf(y)
        # the drawer at the bottom, and greens in it
        span(edge - 0.008, edge - 0.002, 0.108, 0.355, a + 0.012, b - 0.012, "kitchen-shelf", 0.001)
        span(edge - 0.012, edge + 0.004, 0.355, 0.372, a + 0.012, b - 0.012, "kitchen-liner", 0.003)
        curl = lambda d: 1 + 0.13 * math.sin(9 * d.x + 4 * d.y) * math.sin(8 * d.z + 5 * d.y)
        blob((-2.07, 0.2, 4.4), (0.1, 0.09, 0.1), "leaf", n=30, m=20, shape=curl)
        blob((-2.04, 0.17, 4.6), (0.08, 0.065, 0.08), "leaf", n=30, m=20, shape=curl)
        for i, (x, z) in enumerate(((-1.99, 4.72), (-2.07, 4.77), (-2.0, 4.82), (-2.12, 4.7))):
            blob((x, 0.14, z), (0.036, 0.034, 0.036), "red")
        # lowest shelf: eggs in their tray, a pot, lemons
        paint(span(-2.14, -1.91, 0.387, 0.412, 4.27, 4.41, "entry-paint", 0.004, 2, "vc"), "slate")
        for i in range(10):
            blob((-1.935 - (i % 5) * 0.045, 0.424, 4.305 + (i // 5) * 0.07), (0.019, 0.025, 0.019), "cream", n=14, m=9)
        paint(lathe([(0, 0), (0.085, 0), (0.09, 0.006), (0.09, 0.1), (0, 0.1)], (-2.02, 0.385, 4.56), "kitchen-gloss", 34), "navy")
        paint(lathe([(0.094, 0.1), (0.094, 0.108), (0.03, 0.118), (0.012, 0.12), (0.012, 0.13), (0.02, 0.136), (0.018, 0.146), (0, 0.147)], (-2.02, 0.385, 4.56), "kitchen-gloss", 34), "navy")
        for x, z in ((-1.95, 4.73), (-1.96, 4.81), (-2.04, 4.77)):
            blob((x, 0.415, z), (0.037, 0.03, 0.03), "mustard")
        # middle: the cheeses for the fondue, and two boxes of leftovers
        for i, (x, z, c) in enumerate(((-2.0, 4.36, "cheese"), (-2.03, 4.5, "mustard"))):
            sheet([(x + 0.09, z - 0.06), (x + 0.09, z + 0.05), (x - 0.1, z)], 0.07 - i * 0.015, (0, 0.63, 0), "entry-paint", 0.003, bake="vc")
            paint(bpy.context.scene.collection.objects[-1], c)
        for y, c in ((0.63, "red"), (0.7, "navy")):
            paint(span(-2.1, -1.92, y, y + 0.055, 4.63, 4.82, "entry-paint", 0.008, 2, "vc"), "frost")
            paint(span(-2.105, -1.915, y + 0.055, y + 0.067, 4.625, 4.825, "entry-paint", 0.004, 2, "vc"), c)
        # top: jars, a bowl of berries, butter
        for x, z, r, h, c, cap in ((-1.94, 4.29, 0.036, 0.11, "leaf", "white"), (-2.04, 4.33, 0.036, 0.13, "coffee", "mustard"), (-1.95, 4.39, 0.034, 0.1, "red", "cream")):
            flask((x, 0.88, z), r, h, c, cap)
        bowl((-1.99, 0.88, 4.55), 0.08, 0.06, "white")
        for i in range(19):
            t, q = i * 2.4, 0.013 * math.sqrt(i)
            blob((-1.99 + q * math.cos(t), 0.938 - q * 0.12, 4.55 + q * math.sin(t)), (0.0115, 0.011, 0.0115), "navy" if i % 3 else "red", n=10, m=7)
        paint(span(-2.02, -1.92, 0.884, 0.93, 4.7, 4.84, "entry-paint", 0.006, 2, "vc"), "cheese")
        # the freezer: tubs, bags, ice
        for x, z, r, h, c, cap in ((-1.97, 4.33, 0.058, 0.11, "cream", "coffee"), (-1.96, 4.47, 0.058, 0.11, "red", "white")):
            paint(lathe([(0, 0), (r - 0.008, 0), (r, h), (0, h)], (x, 1.225, z), "kitchen-gloss", 28), c)
            paint(lathe([(r + 0.003, h - 0.012), (r + 0.003, h), (0, h + 0.002)], (x, 1.225, z), "kitchen-gloss", 28), cap)
        for i, c in enumerate(("leaf", "orange", "leaf")):
            blob((-2.03, 1.258 + i * 0.05, 4.7), (0.12, 0.031, 0.12), c, n=24, m=12, shape=lambda d: 1 + 0.07 * math.sin(7 * d.x + i) * math.sin(6 * d.z))
        shelf(1.5)
        paint(span(-2.13, -1.91, 1.5, 1.535, 4.28, 4.4, "entry-paint", 0.004, 2, "vc"), "frost")
        paint(span(-2.13, -1.91, 1.536, 1.571, 4.28, 4.4, "entry-paint", 0.004, 2, "vc"), "white")
        paint(span(-2.14, -1.92, 1.5, 1.56, 4.5, 4.78, "entry-paint", 0.006, 2, "vc"), "navy")
        cool = (0.9, 0.97, 1)
        span(-2.1, -1.95, 1.1285, 1.134, 4.46, 4.66, "kitchen-coldlight", 0)
        span(-2.1, -1.95, 1.7135, 1.719, 4.48, 4.64, "kitchen-coldlight", 0)
        light("AREA", (-1.93, 1.12, 4.56), 2.0, cool, 0.4, (-2.02, 0.2, 4.56), 0.12)
        light("AREA", (-1.93, 1.705, 4.56), 0.9, cool, 0.4, (-2.0, 1.2, 4.56), 0.12)
        for y in (0.25, 0.55, 0.8, 1.02):
            light("POINT", (-1.876, y, 4.56), 0.22, cool, 0.02)
        light("POINT", (-1.876, 1.42, 4.56), 0.22, cool, 0.02)

def stool(at, turn):
    """Black, stitched into channels, on a gas-lift post. Faces +x before turning."""
    raw = [(0.2, -0.035), (0.198, -0.012), (0.17, 0.0), (0.08, 0.001), (-0.02, -0.003), (-0.1, 0.0), (-0.152, 0.022), (-0.178, 0.065), (-0.192, 0.15), (-0.206, 0.25), (-0.22, 0.345)]
    fine = smooth_path([(a, b, 0) for a, b in raw], 16)
    d = [0]
    for a, b in zip(fine, fine[1:]):
        d.append(d[-1] + (b - a).length)
    L, cells, steps = d[-1], 7, (0, 0.04, 0.12, 0.27, 0.5, 0.73, 0.88, 0.96)
    ends = (0, 0.0015, 0.005, 0.01, 0.017, 0.026, 0.038, 0.052)
    stations = sorted({round(t, 5) for t in [(i + s) / cells for i in range(cells) for s in steps] + [e / L for e in ends] + [1 - e / L for e in ends]})
    puff = lambda t: (4 * (t % 1) * (1 - t % 1)) ** 0.55 if 0 < t % 1 < 1 else 0
    W, UP, LOW, ROUND = 0.194, 0.0145, -0.042, 0.052  # half its width, top and underside, corner radius
    cols = [(i + s) / 3 for i in range(3) for s in steps] + [1]
    bend = lambda e, r: math.sqrt(max(0, 1 - (1 - min(1, e / r)) ** 2))  # a quarter circle, 0 at the edge
    def at_s(s):
        i = max(1, min(len(d) - 1, int(np.searchsorted(d, s))))
        f = (s - d[i - 1]) / (d[i] - d[i - 1])
        p = fine[i - 1].lerp(fine[i], f)
        t = (fine[min(i + 2, len(fine) - 1)] - fine[max(i - 3, 0)]).normalized()
        return p, Vector((t.y, -t.x, 0))  # points up from the seat, forward from the back
    rings, welts = [], ([], [])
    for st in stations:
        p, nrm = at_s(st * L)
        e = min(st, 1 - st) * L
        half = W - ROUND * (1 - bend(e, ROUND))
        thick = 0.12 + 0.88 * bend(e, 0.02)
        mid, r = (UP + LOW) / 2, (UP - LOW) / 2 * thick
        put = lambda y, h: p + nrm * h + Vector((0, 0, y))
        ring = [put((2 * c - 1) * half, mid + r + 0.016 * puff(c * 3) * puff(st * cells) ** 0.8 * thick) for c in cols]
        for sgn in (1, -1):  # round one side, underneath, and up the other
            arc_ = [put(sgn * (half + 0.012 * thick * math.cos(a)), mid + r * math.sin(a)) for a in (math.pi * (0.5 - j / 8) for j in range(1, 9))]
            ring += arc_ if sgn > 0 else [put(0.0, mid - r)] + arc_[::-1]
        rings.append([tuple(q) for q in ring])
        for sgn, w in zip((1, -1), welts):
            w.append(put(sgn * (half + 0.0035), mid + r - 0.0005))
    seat = ring_mesh(rings, "kitchen-seat", "seat", smooth=70)
    # the seam round its edge
    welt = sweep(welts[0] + welts[1][::-1] + welts[0][:1], 0.0024, "kitchen-seat", 6, "welt")
    welt.matrix_basis = Matrix.Translation((0, 0, 0.68))
    seat.matrix_basis = Matrix.Translation((0, 0, 0.68))
    obs = [seat, welt]
    obs.append(lathe([(0, 0.0), (0.198, 0.0), (0.2, 0.004), (0.197, 0.009), (0.16, 0.014), (0.07, 0.022), (0.038, 0.032), (0.032, 0.045), (0, 0.045)], (0, 0, 0), "mirror", 36))
    obs.append(lathe([(0, 0.03), (0.029, 0.03), (0.029, 0.4), (0.0265, 0.405), (0.019, 0.407), (0.019, 0.61), (0.035, 0.618), (0.04, 0.63), (0, 0.63)], (0, 0, 0), "mirror", 20))
    obs.append(box(0.2, 0.02, 0.2, (0, 0.636, 0), "black", 0.006, seg=2, bake="vc"))
    foot = [(0.0, 0.29, -0.03), (0.04, 0.287, -0.085), (0.11, 0.28, -0.118), (0.175, 0.276, -0.08), (0.196, 0.275, 0), (0.175, 0.276, 0.08), (0.11, 0.28, 0.118), (0.04, 0.287, 0.085), (0.0, 0.29, 0.03)]
    obs.append(sweep(smooth_path(foot, 6), 0.0095, "mirror", 12))
    obs.append(lathe([(0.028, 0.27), (0.036, 0.272), (0.036, 0.308), (0.028, 0.31)], (0, 0, 0), "mirror", 20))
    obs.append(sweep(smooth_path([(0.0, 0.615, 0.03), (0.0, 0.612, 0.1), (0.01, 0.6, 0.17), (0.012, 0.585, 0.2)], 4), 0.0045, "mirror", 8))
    gather(obs, at, turn)

def balloon(a, b, r, tail=0.0):
    """One twist of a balloon dog, pinched at both ends."""
    a, b = Vector(a), Vector(b)
    n = 12
    pts, rs = [], []
    for i in range(n + 1):
        t = (1 - math.cos(i / n * math.pi)) / 2
        pts.append(a.lerp(b, t))
        rs.append(max(0.0025, r * (1 - abs(2 * t - 1) ** 2.6) ** 0.5))
    return paint(sweep(pts, rs, "kitchen-gloss", 14), "red")

def dog(at, turn=0, scale=1.0):
    """The glossy red balloon dog, nose to +x."""
    o = []
    o.append(balloon((0.062, 0.147, 0), (0.158, 0.137, 0), 0.0275))  # nose
    k = lathe([(0, 0), (0.004, 0.001), (0.0035, 0.004), (0.0075, 0.012), (0.006, 0.015), (0, 0.014)], (0, 0, 0), "kitchen-gloss", 14)
    k.matrix_basis = Matrix.Translation(P(0.155, 0.1375, 0)) @ Matrix.Rotation(math.pi / 2 + 0.1, 4, "Y")
    o.append(paint(k, "red"))
    for s in (-1, 1):
        o.append(balloon((0.066, 0.146, s * 0.004), (0.052, 0.196, s * 0.027), 0.0235))  # ears
        o.append(balloon((0.05, 0.079, s * 0.005), (0.058, 0.001, s * 0.0265), 0.0262))  # legs
        o.append(balloon((-0.088, 0.072, s * 0.005), (-0.102, 0.001, s * 0.0265), 0.0262))
    o.append(balloon((0.062, 0.147, 0), (0.048, 0.076, 0), 0.0215))  # neck
    o.append(balloon((0.052, 0.076, 0), (-0.092, 0.071, 0), 0.0325))  # body
    o.append(balloon((-0.09, 0.07, 0), (-0.123, 0.12, 0), 0.0195))  # tail
    o.append(balloon((-0.12, 0.117, 0), (-0.129, 0.137, 0), 0.0075))
    gather(o, at, turn, scale)

def shelves():
    """Two small walnut picture ledges on the wall towards the hall."""
    x0, x1 = 0.31, 0.73
    for y in (1.35, 1.75):
        span(x0, x1, y - 0.0175, y, FRONT - 0.14, FRONT, "walnut", 0.002, 2)
        span(x0, x1, y - 0.001, y + 0.045, FRONT - 0.014, FRONT, "walnut", 0.002, 2)
        span(x0, x1, y - 0.0175, y + 0.014, FRONT - 0.147, FRONT - 0.135, "walnut", 0.002, 2)
    dog((0.505, 1.75, FRONT - 0.0745), 0.0, 1.1)
    # where a photograph stands at home: a plant and two books instead
    scan("potted_plant_04", (0.63, 1.35, FRONT - 0.0745), 0.6, 0.58, ratio=0.26)
    book_stack((0.43, 1.35, FRONT - 0.0745), [(0.16, 0.098, 0.024, "moss"), (0.145, 0.092, 0.02, "rust")], 0.1)

def fondue(x, z):
    """The enamel pot over its burner, forks in it and beside it."""
    lift = 0.082
    ring = lambda r, y, t: sweep([(x + r * math.cos(a), y, z + r * math.sin(a)) for a in (i / 30 * math.tau for i in range(31))], t, "black", 7)
    ring(0.082, TOP + lift - 0.004, 0.004)
    ring(0.09, TOP + 0.0045, 0.004)
    for i in range(4):
        a = i / 4 * math.tau + 0.5
        at = lambda r, y: (x + r * math.cos(a), TOP + y, z + r * math.sin(a))
        sweep(smooth_path([at(0.09, 0.005), at(0.096, 0.03), at(0.09, 0.06), at(0.08, lift + 0.004), at(0.085, lift + 0.014)], 3), 0.0038, "black", 7)
    lathe([(0, 0.001), (0.036, 0.001), (0.04, 0.006), (0.04, 0.03), (0.034, 0.036), (0.016, 0.038), (0.016, 0.043), (0.012, 0.043), (0, 0.036)], (x, TOP, z), "brass", 32)
    lathe([(0, 0.036), (0.0055, 0.043), (0.007, 0.05), (0.0045, 0.06), (0, 0.072)], (x, TOP, z), "led", 12)
    scan("pot_enamel_01", (x, TOP + lift, z), 0.35, 1, skip=["lid"], ratio=0.38)
    paint(lathe([(0, 0.098), (0.05, 0.0985), (0.0795, 0.097)], (x, TOP + lift, z), "kitchen-gloss", 32), "cheese")
    tips = ("red", "navy", "leaf", "mustard")
    def fork(a, b, tip):  # from the prongs to the end of the handle
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        w = d.cross(Vector((0, 1, 0))).normalized() * 0.0035
        c = a.lerp(b, 0.6)
        sweep([a + d * 0.026, c], 0.0017, "kitchen-steel", 8)
        for s in (-1, 1):
            sweep([a + w * s, a + w * s + d * 0.02, a + d * 0.028], [0.0006, 0.0012, 0.0014], "kitchen-steel", 6)
        sweep([c - d * 0.004, c + d * 0.004, c.lerp(b, 0.5), b - d * 0.017], [0.0036, 0.0048, 0.0052, 0.0048], "black", 10)
        paint(sweep([b - d * 0.017, b - d * 0.004, b], [0.005, 0.005, 0.0028], "kitchen-gloss", 10), tip)
    y = TOP + lift
    fork((x - 0.03, y + 0.045, z + 0.02), (x + 0.118, y + 0.225, z - 0.05), tips[0])
    fork((x + 0.02, y + 0.045, z - 0.01), (x - 0.135, y + 0.21, z + 0.03), tips[1])
    fork((x + 0.135, TOP + 0.0055, z + 0.13), (x + 0.175, TOP + 0.0055, z - 0.125), tips[2])
    with part("fork"):  # this one can be used; its bread waits on it
        fork((x + 0.165, TOP + 0.0055, z + 0.125), (x + 0.215, TOP + 0.0055, z - 0.12), tips[3])
    with part("bread"):
        paint(box(0.023, 0.021, 0.023, (x + 0.1655, TOP + 0.0112, z + 0.122), "entry-paint", 0.004, 0.3, 2, "vc"), "cream")

def mug(at, turn):
    r, h = 0.041, 0.096
    o = [paint(lathe([(0, 0.002), (0.034, 0.002), (0.036, 0), (0.0395, 0.003), (r, 0.008), (r, h - 0.002), (r - 0.0015, h), (r - 0.0035, h - 0.001), (r - 0.004, h - 0.004), (r - 0.004, 0.012), (r - 0.012, 0.006), (0, 0.006)], (0, 0, 0), "kitchen-gloss", 30), "white")]
    o.append(paint(lathe([(0, 0.068), (r - 0.0035, 0.068)], (0, 0, 0), "kitchen-gloss", 32), "coffee"))
    ear = smooth_path([(r - 0.002, 0.079, 0), (r + 0.014, 0.081, 0), (r + 0.029, 0.07, 0), (r + 0.032, 0.049, 0), (r + 0.024, 0.029, 0), (r + 0.01, 0.0195, 0), (r - 0.002, 0.019, 0)], 5)
    o.append(paint(sweep(ear, 0.0062, "kitchen-gloss", 12), "white"))
    gather(o, at, turn)

def oranges(x, z):
    """A black wire bowl of them."""
    ring = lambda r, y, t: sweep([(x + r * math.cos(a), TOP + y, z + r * math.sin(a)) for a in (i / 28 * math.tau for i in range(29))], t, "black", 5)
    ring(0.055, 0.003, 0.0028); ring(0.125, 0.085, 0.0032); ring(0.103, 0.045, 0.0018)
    for i in range(16):
        a = i / 16 * math.tau
        sweep(smooth_path([(x + r * math.cos(a), TOP + y, z + r * math.sin(a)) for r, y in ((0.055, 0.003), (0.085, 0.018), (0.108, 0.05), (0.125, 0.085))], 2), 0.0015, "black", 4)
    R = 0.037
    spots = [(0.062 * math.cos(a), 0.05, 0.062 * math.sin(a)) for a in (i / 5 * math.tau + 0.3 for i in range(5))] + [(0.028, 0.106, 0.018), (-0.036, 0.1, -0.014)]
    for i, (dx, dy, dz) in enumerate(spots):
        o = blob((x + dx, TOP + dy, z + dz), (R, R * 0.95, R), "orange", n=16, m=10, shape=lambda d: 1 - 0.05 * max(0, d.y - 0.94) / 0.06)
        o.rotation_euler = (0.6 * i, 0.9 * i, 0)
        paint(blob((x + dx, TOP + dy + R * 0.93, z + dz), (0.004, 0.0015, 0.004), "leaf", n=8, m=4), "leaf") if i == 5 else None

def crock(x, z):
    """Wooden spoons and a whisk by the cooker."""
    paint(lathe([(0, 0), (0.05, 0), (0.054, 0.004), (0.056, 0.02), (0.056, 0.138), (0.0535, 0.142), (0.051, 0.138), (0.051, 0.02), (0, 0.015)], (x, TOP, z), "kitchen-gloss", 28), "cream")
    for dx, dz, lx, lz, L in ((0.025, 0.01, 0.05, 0.01, 0.27), (-0.02, 0.02, -0.055, 0.02, 0.285), (0.0, -0.02, 0.005, -0.045, 0.255)):
        a, b = Vector((x - dx * 0.6, TOP + 0.02, z - dz * 0.6)), Vector((x + lx, TOP + L, z + lz))
        paint(sweep([a, a.lerp(b, 0.5), b], [0.0055, 0.005, 0.0045], "entry-paint", 8), "spoon")
        d = (b - a).normalized()
        o = blob((0, 0, 0), (0.021, 0.034, 0.0055), "spoon", n=16, m=10)
        o.matrix_basis = Matrix.Translation(P(*(b + d * 0.026))) @ P(0, 1, 0).rotation_difference(P(*d)).to_matrix().to_4x4()
    # two plain jars
    for jx, jz, r, h, c in ((x + 0.13, z + 0.03, 0.03, 0.075, "coffee"), (x + 0.2, z + 0.045, 0.026, 0.095, "mustard")):
        paint(lathe([(0, 0), (r - 0.002, 0), (r, 0.003), (r, h - 0.008), (r - 0.004, h), (0, h)], (jx, TOP, jz), "kitchen-gloss", 24), c)
        disc(r - 0.001, 0.016, (jx, TOP + h + 0.008, jz), "black", 20)

def build():
    b = next(n for n in material("kitchen-shelf").node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Alpha"].default_value = MATS["kitchen-shelf"]["opacity"]
    span(-X, -0.4, 0, 0.006, 3.97, 5.2, "kitchen-tile", 0)
    span(-X, -0.4, 0, 0.008, 3.945, 3.97, "walnut", 0.002)
    base([(-X, 4.1), (-X, 4.158)][::-1])
    wall_cupboards()
    splashback()
    counters()
    sink()
    cooker()
    microwave()
    dishwasher()
    fridge()
    stool((0.46, 0, 4.2), math.pi - 0.12)
    stool((0.47, 0, 4.79), math.pi + 0.07)
    shelves()
    fondue(-0.17, 4.3)
    mug((0.13, TOP, 4.62), 0.9)
    oranges(-1.52, 5.33)
    crock(-0.27, 5.52)
    scan("modern_ceiling_lamp_01", (-0.9, H - 1.173 * 0.8, 3.1), 0, 0.8)
    light("POINT", (-0.9, 1.9, 3.1), 52.0, (1, 0.8, 0.58), 0.16)
    for z in (4.15, 4.8):  # lights let into the ceiling
        lathe([(0.042, H - 0.001), (0.046, H - 0.006), (0.062, H - 0.006), (0.066, H)], (-1.05, 0, z), "trim", 32)
        cyl(0.043, 0.002, (-1.05, H - 0.0015, z), "led", 24)
    light("AREA", (-1.0, H - 0.03, 4.5), 26.0, (1, 0.8, 0.6), 1.2, (-1.0, 0, 4.5), 0.8)
