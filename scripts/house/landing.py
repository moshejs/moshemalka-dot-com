"""The stairs and the hall they lead to: oak, with turned balusters."""
from common import *
from living_kit import *

OAK = "landing-oak"
# a handrail cut across: flat underneath, rounded over the top
RAIL = [(-0.022, -0.026), (0.022, -0.026), (0.024, -0.012), (0.03, 0.002), (0.029, 0.014), (0.02, 0.024), (0.0, 0.028), (-0.02, 0.024), (-0.029, 0.014), (-0.03, 0.002), (-0.024, -0.012)]

HEAD = WELL[0] + 0.005  # the post at the top of the stairs

def baluster(x, z, y0, y1):
    """Square at the foot, turned above it, thinning toward the rail."""
    h, b = y1 - y0, 0.2
    box(0.032, b, 0.032, (x, y0 + b / 2, z), OAK, 0.002, seg=1, bake="vc")
    t = [(0.0155, b), (0.011, b + 0.012), (0.0165, b + 0.024), (0.0165, b + 0.034), (0.0105, b + 0.05), (0.0155, b + 0.11), (0.0145, b + 0.2), (0.0105, h - 0.02), (0.0105, h + 0.012)]
    lathe(t, (x, y0, z), OAK, 10)

def newel(x, z, y0):
    """A post with a ball on it."""
    a = 0.088
    box(a, 0.34, a, (x, y0 + 0.17, z), OAK, 0.006, seg=2, bake="vc")
    r = a / 2
    lathe([(0, 0.338), (r - 0.004, 0.338), (r - 0.012, 0.352), (r - 0.002, 0.366), (r - 0.002, 0.38), (r - 0.018, 0.4), (r - 0.006, 0.46), (r - 0.008, 0.56), (r - 0.019, 0.7), (r - 0.017, 0.72), (r - 0.004, 0.735), (r - 0.004, 0.75), (r - 0.014, 0.765), (r - 0.012, 0.782), (0, 0.782)], (x, y0, z), OAK, 24)
    box(a, 0.23, a, (x, y0 + 0.895, z), OAK, 0.006, seg=2, bake="vc")
    lathe([(0, 1.008), (r - 0.002, 1.008), (r - 0.001, 1.018), (r - 0.016, 1.028), (0.02, 1.034)] + [(0.037 * math.sin(q), 1.068 - 0.037 * math.cos(q)) for q in [0.55 + i * (math.pi - 0.55) / 11 for i in range(12)]], (x, y0, z), OAK, 24)

def carcass(x0, x1, z0, n, rise, run, down):
    """What the treads lie on, in one piece, so its side shows no joints."""
    bm = bmesh.new()
    seen = {}
    def v(i, j, x):
        if (i, j, x) not in seen:
            y = 0 if j == 0 else rise * j - down
            seen[i, j, x] = bm.verts.new(P(x, y, z0 + run * i))
        return seen[i, j, x]
    for i in range(n):
        for j in range(i + 1):
            bm.faces.new((v(i, j, x0), v(i + 1, j, x0), v(i + 1, j + 1, x0), v(i, j + 1, x0)))
        bm.faces.new((v(i, i, x0), v(i, i + 1, x0), v(i, i + 1, x1), v(i, i, x1)))
        bm.faces.new((v(i, i + 1, x0), v(i + 1, i + 1, x0), v(i + 1, i + 1, x1), v(i, i + 1, x1)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    side = next(f for f in bm.faces if all(abs(w.co.x - x0) < 1e-6 for w in f.verts))
    side.normal_update()
    if side.normal.x > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    finish(bm, "carcass", "trim", (0, 0, 0), 0, "lm", 30)

def stairs():
    sx, sw, sz0, n = 1.94, 0.92, -0.55, 15
    rise, run = F / n, 0.26
    side = sx - sw / 2
    bx = side + 0.055
    slope = rise / run
    top = lambda z: rise + 0.84 + slope * (z - sz0 - run * 0.5)  # the rail's underside
    carcass(side, sx + sw / 2, sz0, n, rise, run, 0.034)
    for i in range(n):
        y, z = rise * (i + 1), sz0 + run * (i + 0.5)
        box(sw + 0.03, 0.034, run + 0.035, (sx - 0.015, y - 0.017, z - 0.018), OAK, 0.01)
        # let 4 mm into the tread below, and flush with the side: no gap to see into
        box(sw, rise - 0.03, 0.009, (sx, y - 0.034 - (rise - 0.03) / 2, z - run / 2 - 0.0035), OAK)
        for dz in (-0.065, 0.065):
            if i in (0, n - 1):
                continue
            baluster(bx, z + dz, y, top(z + dz))
    newel(bx, sz0 + 0.19, rise)  # back on the tread, clear of the view of the TV
    a, b = sz0 + 0.22, 3.28  # it ends in the post at the head of the stairs, which the hall's rail shares
    up = lambda z, x=bx: (x, top(z) + 0.028, z)
    sweep([up(a), up(a + 0.4), up(2.2), up(3.0), up(3.14, bx - 0.012), up(b, HEAD + 0.018)], 0, OAK, n=40, section=RAIL, smooth=40)

    # an oak lip on the edge of the floor above, over the walnut one that
    # rooms.stairwell() gives it when it closes the gap between the floors
    x0, z0, z1 = WELL
    x1, y, h = x0 + 0.028, F - 0.013, 0.042
    box(x1 - 1.378, h, z1 - z0 + 0.056, ((x1 + 1.378) / 2, y, (z0 + z1) / 2 - 0.028), OAK, 0.006)
    box(X - x1 + 0.03, h, 0.084, ((X + x1 + 0.01) / 2, y, z0 - 0.014), OAK, 0.006)

# his photographs along the hall: size, centre 13 mm off the wall, facing. The
# pictures are put in by components/home/pictures/living.ts
HUNG = [((0.42, 0.6), (0.445, F + 1.5, 1.1), math.pi / 2), ((0.45, 0.6), (0.445, F + 1.5, 2.2), math.pi / 2),
        ((0.4, 0.6), (0.445, F + 1.5, 3.3), math.pi / 2), ((0.75, 0.5), (X - 0.015, F + 1.5, 3.05), -math.pi / 2)]

def hall():
    x = WELL[0] - 0.045
    a, b = 0.5, 3.3
    newel(x, a, F + 0.008)
    newel(HEAD, b, F + 0.008)
    n = 22
    for i in range(n):
        baluster(x, a + (b - a) * (i + 1) / (n + 1), F + 0.008, F + 0.87)
    y = F + 0.897
    sweep([(x, y, a + 0.04), (x, y, a + 0.5), (x, y, 2.6), (x, y, 3.0), (x + 0.012, y, 3.14), (HEAD - 0.018, y, b - 0.02)], 0, OAK, n=32, section=RAIL, smooth=40)
    for (w, h), at, rot in HUNG:
        frame(w, h, at, rot, "black", 0.024, 0.018)
    crown((1.8, F + 1.55, 0.412))
    hamper((0.6, F, 0.8))
    lamp((0.95, TOP2, 2.3))

def crown(at):
    """The little red canvas by the bedroom door."""
    x, y, z = at
    w, h = 0.27, 0.36
    paint(box(w, h, 0.022, (x, y, z + 0.0115), "living-print", 0.002, seg=1, bake="vc"), "red")
    q = [(x + a * w * 0.495, y + b * h * 0.495, z + 0.0231) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    shape(q, [(0, 1, 2, 3)], [inr(rect("crown", 3), *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))], "living-print", 30)

def hamper(at):
    """Split bamboo, a lid, and a rope handle."""
    x, y, z = at
    w, d, h = 0.32, 0.42, 0.54
    paint(box(w, h, d, (x, y + h / 2 + 0.004, z), "living-print", 0.022, seg=3, bake="vc"), "bamboo")
    paint(box(w + 0.006, 0.012, d + 0.006, (x, y + h - 0.052, z), "living-print", 0.004, seg=1, bake="vc"), "straw")
    paint(box(w + 0.012, 0.03, d + 0.012, (x, y + h + 0.012, z), "living-print", 0.012, seg=3, bake="vc"), "bamboo")
    f = z + d / 2
    sweep([(x - 0.07, y + h - 0.1, f - 0.004), (x - 0.066, y + h - 0.13, f + 0.012), (x, y + h - 0.175, f + 0.018), (x + 0.066, y + h - 0.13, f + 0.012), (x + 0.07, y + h - 0.1, f - 0.004)], 0.0065, "living-print", 8, 18, part="bone")

def lamp(at):
    """Three curling arms, each with a bell of patterned red glass."""
    x, y, z = at
    turn([(0, -0.052), (0.02, -0.05), (0.045, -0.036), (0.064, -0.012), (0.066, 0.0), (0, 0.0)], at, "mirror", 32)
    for k in range(3):
        a = 0.5 + k * math.tau / 3
        c, s = math.cos(a), math.sin(a)
        w = lambda r, h, q=0.0: (x + r * c - q * s, y + h, z + r * s + q * c)
        sweep([w(0.02, -0.045), w(0.06, -0.12, 0.02), w(0.13, -0.135, 0.045), w(0.175, -0.085, 0.03), w(0.2, -0.055, 0.0), w(0.235, -0.075, -0.015), w(0.25, -0.115, -0.01)], 0.0058, "mirror", 10, 34)
        o, ax = Vector(w(0.25, -0.112, -0.01)), Vector((0.42 * c, -1, 0.42 * s)).normalized()
        turn([(0, -0.006), (0.021, -0.004), (0.023, 0.014), (0.019, 0.026)], o, "mirror", 20, axis=ax)
        turn([(0.018, 0.016), (0.036, 0.026), (0.045, 0.055), (0.047, 0.09), (0.05, 0.122), (0.0475, 0.122), (0.0445, 0.09), (0.0425, 0.056), (0.034, 0.03), (0.018, 0.02)], o, "living-print", 24, "glass", ax)
        turn([(0, 0.03), (0.012, 0.036), (0.019, 0.056), (0.016, 0.078), (0, 0.088)], o, "led", 14, axis=ax)
    light("POINT", (x, y - 0.4, z), 44.0, (1, 0.8, 0.58), 0.12)
