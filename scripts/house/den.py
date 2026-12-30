"""The den: desk, screens, photo wall, and what he keeps up here: his name
painting, the cream recliner, the turning bookcase, the zigzag of books."""
from common import *

def build():
    box(X * 2, H2, 0.1, (0, F + H2 / 2, BACK2 + 0.05), "wallDen")
    skirting(-X, BACK2 - 0.009, X, BACK2 - 0.009, F, "trimDen")
    skirting(-X + 0.009, SPLIT, -X + 0.009, BACK2, F, "trimDen")
    skirting(X - 0.009, SPLIT, X - 0.009, BACK2, F, "trimDen")
    desk(-0.55, F + 0.74, BACK2 - 0.42)
    microphone(0.363, F + 0.74, BACK2 - 0.1)
    placed((0.16, F + 0.014, 6.56), 3.62, mesh_chair)
    placed((-1.95, F, 7.52), math.pi, cabinet)
    placed((0.655, F, 7.5), math.pi + 0.16, bookcase)
    placed((1.0, F, 7.66), math.pi, zigzag)
    placed((1.31, F, 6.93), math.pi + 0.55, recliner)
    den_rug(2.0, 2.7, (-0.45, F + 0.002, 6.04), math.pi / 2)
    # the name painting: a board, with the picture hung on it by the site
    box(1.3, 0.417, 0.012, (-0.55, F + 1.87, BACK2 - 0.012), "den-mount", 0.0015, seg=1)
    # window
    wx, wy, ww, wh = 1.55, F + 1.45, 0.95, 1.15
    for s in (-1, 0, 1):
        box(0.04, wh + 0.04, 0.05, (wx + s * ww / 2, wy, BACK2 - 0.025), "black", 0.004)
    for s in (-1, 1):
        box(ww + 0.04, 0.04, 0.05, (wx, wy + s * wh / 2, BACK2 - 0.025), "black", 0.004)
    with part("sash"):  # the half that slides, over the other
        x0, x1 = wx - ww / 2 + 0.018, wx + 0.018
        for x in (x0 + 0.018, x1 - 0.018):
            box(0.036, wh - 0.045, 0.022, (x, wy, BACK2 - 0.063), "black", 0.003)
        for s in (-1, 1):
            box(x1 - x0 - 0.072, 0.036, 0.022, ((x0 + x1) / 2, wy + s * (wh / 2 - 0.0405), BACK2 - 0.063), "black", 0.003)
        box(0.012, 0.12, 0.014, (x0 + 0.018, wy - 0.1, BACK2 - 0.08), "brass", 0.004)
    light("AREA", (wx, wy, BACK2 - 0.09), 18.0, (0.72, 0.62, 0.95), ww, (wx, wy - 0.4, 0), wh)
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
    light("POINT", (0.1, TOP2 - 0.33, 5.9), 125, (1, 0.8, 0.58), 0.16)

# ── building at the origin, facing +z, then standing it in the room ──

def placed(at, rot, make):
    before = set(bpy.data.objects)
    make()
    M = Matrix.Translation(P(*at)) @ Matrix.Rotation(rot, 4, "Z")
    for o in bpy.data.objects:
        if o not in before:
            o.matrix_basis = M @ o.matrix_basis

def bar(a, b, w, t, mat, r=0.003, seg=2, bake="vc", up=(0, 1, 0)):
    """A flat bar from one point to another: w across, t thick along `up`."""
    pa, pb = P(*a), P(*b)
    y = (pb - pa).normalized()
    x = y.cross(P(*up)).normalized()
    z = x.cross(y)
    L = (pb - pa).length
    o = box(w, t, L, (0, 0, 0), mat, r, seg=seg, bake=bake)
    o.matrix_basis = Matrix.Translation((pa + pb) / 2) @ Matrix((x, y, z)).transposed().to_4x4()
    return o

def rod(a, b, r, mat, n=16, bevel=0.0):
    pa, pb = P(*a), P(*b)
    o = cyl(r, (pb - pa).length, (0, 0, 0), mat, n, bevel)
    o.matrix_basis = Matrix.Translation((pa + pb) / 2) @ (pb - pa).to_track_quat("Z", "Y").to_matrix().to_4x4()
    return o

def loft(sections, mat, n=28, cap=True, smooth=60, name="loft"):
    """Skin over rounded outlines. Each is (centre, across, along, half width,
    half depth, squareness): 2 is an ellipse, 5 nearly a rectangle."""
    bm = bmesh.new()
    rings = []
    for c, a, b, hw, hd, sq in sections:
        c, a, b = P(*c), P(*a).normalized(), P(*b).normalized()
        ring = []
        for i in range(n):
            t = i / n * math.tau
            u, v = math.cos(t), math.sin(t)
            ring.append(bm.verts.new(c + a * hw * math.copysign(abs(u) ** (2 / sq), u) + b * hd * math.copysign(abs(v) ** (2 / sq), v)))
        rings.append(ring)
    for p, q in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]))
    if cap:
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, name, mat, (0, 0, 0), 0, "vc", smooth)

def padded(w, h, d, r, mat, shape, cuts=(24, 24, 5), name="pad"):
    """Upholstery: a rounded slab, w across, h along, d thick, that `shape` bends.
    shape(u, v, side, p) gets the place on the slab (-1..1), +1 front to -1 back,
    and the point, and returns where it goes, all in site coordinates."""
    bm = bmesh.new()
    seen = {}
    nx, ny, nz = cuts
    H = (w / 2, h / 2, d / 2)
    r = min(r, d / 2 * 0.98)
    def grid(k):  # closer together near the edge, where it curves
        return [math.copysign(abs(q) ** 0.62, q) for q in (2 * i / k - 1 for i in range(k + 1))]
    G = (grid(nx), grid(ny), grid(nz))
    def vert(i, j, k):
        if (i, j, k) not in seen:
            q = (G[0][i], G[1][j], G[2][k])
            p = [q[a] * H[a] for a in range(3)]
            lim = (H[0] - r * 1.6, H[1] - r * 1.6, H[2] - r)
            inn = [max(-lim[a], min(lim[a], p[a])) for a in range(3)]
            o = [(p[a] - inn[a]) / (H[a] - lim[a]) for a in range(3)]
            L = math.sqrt(sum(c * c for c in o))
            if L > 1e-6:
                k_ = max(abs(c) for c in o) / L
                o = [c * k_ for c in o]
            p = [inn[a] + o[a] * (H[a] - lim[a]) for a in range(3)]
            seen[i, j, k] = bm.verts.new(P(*shape(q[0], q[1], q[2], p)))
        return seen[i, j, k]
    def side(f, a, b):
        for i in range(a):
            for j in range(b):
                bm.faces.new((vert(*f(i, j)), vert(*f(i + 1, j)), vert(*f(i + 1, j + 1)), vert(*f(i, j + 1))))
    for e in (0, nz): side(lambda i, j: (i, j, e), nx, ny)
    for e in (0, ny): side(lambda i, j: (i, e, j), nx, nz)
    for e in (0, nx): side(lambda i, j: (e, i, j), ny, nz)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, name, mat, (0, 0, 0), 0, "vc", 180)

def crease(x, y, z, k=1.0, seed=0):
    """Leather that has been sat in: broad dents, then fine wrinkles."""
    return k * (noise.noise(Vector((x * 6 + seed, y * 6, z * 6))) * 0.007 + noise.noise(Vector((x * 22 + seed, y * 13, z * 15))) * 0.0028)

def dip(v, at, wide):
    return math.exp(-(((v - at) / wide) ** 2))

# ── his desk ──

def desk(dx, dy, dz):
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
    lathe([(0, 0), (0.034, 0), (0.038, 0.006), (0.04, 0.09), (0.036, 0.09), (0.033, 0.01), (0, 0.01)], (dx - 0.6, dy, dz - 0.17), "clay", 32)
    tube([(dx - 0.635, dy + 0.07, dz - 0.17), (dx - 0.67, dy + 0.07, dz - 0.17), (dx - 0.67, dy + 0.025, dz - 0.17), (dx - 0.635, dy + 0.025, dz - 0.17)], 0.005, "clay", 8)

def microphone(x, y, z):
    """A broadcast microphone on a sprung arm clamped to the back of the desk."""
    m = "den-plastic"
    box(0.05, 0.03, 0.07, (x, y + 0.015, z - 0.03), m, 0.005)
    box(0.05, 0.02, 0.06, (x, y - 0.052, z - 0.03), m, 0.005)
    rod((x, y - 0.1, z - 0.03), (x, y - 0.05, z - 0.03), 0.008, m)
    cyl(0.016, 0.11, (x, y + 0.08, z - 0.03), m, 24, 0.003)
    a, b, c = (x, y + 0.15, z - 0.03), (x + 0.03, y + 0.45, z - 0.13), (x - 0.045, y + 0.43, z - 0.4)
    for s in (-0.011, 0.011):
        rod((a[0] + s, a[1], a[2]), (b[0] + s, b[1], b[2]), 0.0055, m, 10)
        rod((b[0] + s, b[1], b[2]), (c[0] + s, c[1], c[2]), 0.0055, m, 10)
    for p, r in ((a, 0.02), (b, 0.021), (c, 0.017)):
        rod((p[0] - 0.02, p[1], p[2]), (p[0] + 0.02, p[1], p[2]), r, m, 24, 0.003)
    # yoke, body, foam end, and the collar that joins them
    rod(c, (c[0], c[1] - 0.045, c[2] - 0.012), 0.007, m, 12)
    d = Vector((-0.82, -0.06, -0.57)).normalized()  # turned to whoever sits here
    o = Vector((c[0] + 0.02, c[1] - 0.075, c[2] - 0.012))
    at = lambda t: tuple(o + d * t)
    rod(at(-0.075), at(0.015), 0.027, m, 32, 0.006)
    rod(at(0.012), at(0.024), 0.0285, "den-steel", 32, 0.002)
    rod(at(0.022), at(0.105), 0.031, m, 32, 0.014)
    tube([a, (x + 0.05, y + 0.25, z - 0.04), (x + 0.06, y + 0.42, z - 0.1), (b[0] + 0.02, b[1] - 0.05, b[2] - 0.12), (c[0] + 0.03, c[1] - 0.06, c[2] + 0.02), at(-0.074)], 0.003, m, 8)

# ── chairs ──

def star(hub, reach, drop=0.05):
    """Five legs on twin-wheel castors, and the gas column."""
    m = "den-plastic"
    for i in range(5):
        t = i / 5 * math.tau + 0.3
        c, s = math.sin(t), math.cos(t)
        side = (s, 0, -c)
        up = lambda k: hub - drop * k ** 2
        loft([((c * reach * k, up(k), s * reach * k), side, (0, 1, 0), 0.03 - 0.012 * k, 0.021 - 0.008 * k, 4) for k in (0.05, 0.35, 0.7, 0.93, 1.0)], m, 14)
        x, z = c * reach * 0.97, s * reach * 0.97
        rod((x, 0.05, z), (x, up(1), z), 0.007, m, 10)
        q = t + 0.9 + i
        ax = Vector((math.cos(q), 0, math.sin(q)))
        for k in (-1, 1):
            p = Vector((x, 0.0275, z)) + ax * 0.014 * k
            rod(tuple(p - ax * 0.0095), tuple(p + ax * 0.0095), 0.0275, m, 22, 0.004)
        rod(tuple(Vector((x, 0.034, z)) - ax * 0.02), tuple(Vector((x, 0.034, z)) + ax * 0.02), 0.019, m, 14)
    cyl(0.04, 0.05, (0, hub, 0), m, 28, 0.006)

def recliner():
    m = "den-leather"
    star(0.1, 0.32)
    cyl(0.026, 0.17, (0, 0.2, 0), "den-plastic", 24)
    box(0.36, 0.05, 0.34, (0, 0.3, -0.02), "den-plastic", 0.012)
    # seat: a firm base with a softer top that rolls over the front edge
    def base(u, v, s, p):
        return p[0], 0.355 + p[2] - 0.012 * (1 + v), 0.02 + p[1]
    padded(0.55, 0.56, 0.085, 0.036, m, base, (14, 14, 4))
    def seat(u, v, s, p):
        x, z, y = p[0], p[1], p[2]
        top = max(0, s)
        y += 0.03 * (1 - u * u) * (1 - v * v) * top - 0.022 * dip(v, 0.28, 0.05) * top * (1 - 0.6 * u * u)
        y -= 0.05 * max(0, (v - 0.45) / 0.55) ** 2           # waterfall
        gather = math.sin(u * 34 + 2 * math.sin(u * 9)) * 0.0055 * (dip(v, 0.36, 0.09) + dip(v, 0.95, 0.14)) * (0.4 + top)
        return x * (1 - 0.05 * max(0, -v)), 0.452 + y + gather + crease(x, 0, z, 1.6) * (0.3 + top), 0.035 + z + 0.02 * (1 - u * u) * max(0, v)
    padded(0.57, 0.6, 0.12, 0.055, m, seat, (40, 34, 6))
    # back: leaning, narrower at the shoulders, a head pillow over a gathered panel
    lean = 0.3
    def on_back(x, h, out):
        """h up the back from the seat, out towards whoever sits in it."""
        curve = 0.045 * math.sin(min(1, h / 0.72) * math.pi) - 0.02
        out += curve
        return x, 0.45 + h * math.cos(lean) + out * math.sin(lean), -0.2 - h * math.sin(lean) + out * math.cos(lean)
    def shell(u, v, s, p):
        h = 0.38 + p[1]
        w = 1 - 0.16 * max(0, v) ** 2 - 0.04 * max(0, -v)
        return on_back(p[0] * w, h, -0.052 + p[2] + 0.022 * u * u)
    padded(0.58, 0.82, 0.07, 0.034, m, shell, (16, 20, 4))
    def panel(u, v, s, p):
        x, h = p[0], 0.29 + p[1]
        f = max(0, s)
        pull = max(0, (v - 0.05) / 0.95)                      # gathers under the head pillow
        fold = math.sin(u * 17 + 1.6 * math.sin(u * 5 + 1) + 1.2 * (1 - pull)) * 0.0125 * pull ** 1.2 * f * (1 - u ** 6)
        fold -= 0.011 * dip(abs(u), 0.7 + 0.08 * v, 0.045) * f    # the seams either side
        out = p[2] + f * (0.03 * (1 - u ** 4) * (1 - v * v) - 0.014 * dip(v, -0.32, 0.05) * (1 - u ** 4)) + 0.03 * u * u
        w = 1 - 0.05 * max(0, v) ** 2
        return on_back(x * w, h, 0.012 + out + fold + crease(x, h, 0, 1.7, 4) * f)
    padded(0.57, 0.56, 0.1, 0.048, m, panel, (52, 34, 6))
    def head(u, v, s, p):
        x, h = p[0], 0.665 + p[1]
        f = max(0, s)
        out = p[2] + f * 0.028 * (1 - u ** 4) * (1 - v * v) + 0.022 * u * u - 0.03 * max(0, v) ** 2
        pucker = math.sin(u * 30 + 2 * math.sin(u * 7)) * 0.003 * dip(v, -0.95, 0.3) * f
        w = 1 - 0.07 * max(0, v) ** 2
        return on_back(x * w, h, 0.012 + out + pucker + crease(x, h, 0, 1.4, 9) * f)
    padded(0.54, 0.25, 0.13, 0.062, m, head, (36, 20, 7))
    # the loose lumbar cushion
    def loose(u, v, s, p):
        e = 0.1 + 0.9 * ((1 - u * u) * (1 - v * v)) ** 0.75  # filled in the middle, a seam at the edge
        ears = 1 + 0.07 * abs(u * v) ** 2 - 0.05 * (1 - abs(u * v))
        return on_back(0.015 + p[0] * ears + p[1] * 0.05, 0.215 + p[1] * ears - p[0] * 0.05, 0.12 + s * 0.095 * e + crease(p[0], p[1], 0, 2.2, 2) * e + 0.02 * u * u)
    padded(0.42, 0.25, 0.15, 0.06, m, loose, (30, 20, 6))
    # footrest, drawn out from under the seat
    def foot(u, v, s, p):
        y = p[2] + 0.018 * (1 - u * u) * (1 - v * v) * max(0, s) + crease(p[0], 1, p[1], 1.4, 6)
        z = 0.44 + p[1]
        return p[0], 0.292 + y - 0.16 * (z - 0.34), z
    padded(0.46, 0.27, 0.075, 0.036, m, foot, (24, 16, 5))
    for s in (-1, 1):
        rod((s * 0.15, 0.285, 0.1), (s * 0.15, 0.262, 0.42), 0.008, "den-plastic", 10)
    for s in (-1, 1):  # arms: a long pad that turns down at the front, on a bent steel tube
        x = s * 0.335
        path = [(-0.27, 0.575, 0.03), (-0.24, 0.612, 0.036), (-0.14, 0.636, 0.04), (0.0, 0.642, 0.042), (0.12, 0.634, 0.042), (0.2, 0.606, 0.042), (0.245, 0.555, 0.04), (0.255, 0.49, 0.036), (0.24, 0.43, 0.03), (0.215, 0.395, 0.018)]
        secs = []
        for i, (z, y, t) in enumerate(path):
            a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
            tz, ty = b[0] - a[0], b[1] - a[1]
            k = 1 if 0 < i < len(path) - 1 else 0.7
            secs.append(((x, y, z), (1, 0, 0), (0, tz, -ty), 0.056 * k, t * k, 3))
        # rounder between the measured sections
        fine = []
        for i in range((len(secs) - 1) * 3 + 1):
            t = i / 3
            k = min(int(t), len(secs) - 2)
            f = t - k
            pts = [secs[max(0, min(len(secs) - 1, k + j))] for j in (-1, 0, 1, 2)]
            cr = lambda a, b, c, d: 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
            vec = lambda j: tuple(cr(*(q[j][n] for q in pts)) for n in range(3))
            fine.append((vec(0), (1, 0, 0), vec(2), cr(*(q[3] for q in pts)), cr(*(q[4] for q in pts)), 3))
        loft(fine, m, 24)
        # the side panel between pad and seat, with its round knob
        def panel_(u, v, q, p):
            return x - s * 0.012 + p[2], 0.487 + p[1] - 0.03 * u * (v < 0), -0.015 + p[0] * (1 - 0.12 * (1 - v) / 2)
        padded(0.42, 0.265, 0.045, 0.02, m, panel_, (12, 10, 4))
        rod((x + s * 0.012, 0.47, 0.02), (x + s * 0.034, 0.47, 0.02), 0.036, "den-plastic", 32, 0.005)
        rod((x + s * 0.03, 0.47, 0.02), (x + s * 0.042, 0.47, 0.02), 0.02, "den-plastic", 24, 0.004)
        tx = x + s * 0.02
        tube([(tx, 0.56, -0.23), (tx, 0.44, -0.255), (tx, 0.32, -0.27), (tx, 0.265, -0.25), (tx, 0.262, -0.18), (tx, 0.262, 0.0), (tx, 0.262, 0.1), (tx, 0.29, 0.16), (tx, 0.38, 0.2), (tx, 0.45, 0.215)], 0.011, m, 12, res=4)
        for z in (-0.14, 0.05):
            rod((tx, 0.262, z), (s * 0.16, 0.29, z), 0.01, m, 12)

def mesh_chair():
    m = "den-plastic"
    star(0.09, 0.31)
    cyl(0.025, 0.24, (0, 0.21, 0), "den-steel", 24)
    box(0.24, 0.06, 0.28, (0, 0.36, -0.02), m, 0.015)
    def seat(u, v, s, p):
        y = p[2] - 0.045 * max(0, (v - 0.4) / 0.6) ** 2 - 0.012 * (1 - u * u) * (1 - v * v) + 0.012 * u * u
        return p[0] * (1 - 0.1 * max(0, -v)), 0.44 + y, 0.02 + p[1]
    padded(0.5, 0.47, 0.06, 0.028, m, seat, (20, 18, 4))
    # the back: a frame with a woven sheet stretched in it, that you can see through
    def at(u, v):
        half = 0.235 + 0.02 * math.sin(v * math.pi) - 0.045 * v ** 3
        y = 0.5 + v * 0.53
        z = -0.245 - 0.12 * v + 0.04 * math.sin(v * math.pi * 1.1) + 0.05 * u * u
        return u * half, y, z
    ring = [at(-1, i / 7) for i in range(8)] + [at(-0.55, 1.03), at(0, 1.045), at(0.55, 1.03)] + [at(1, 1 - i / 7) for i in range(8)] + [at(0.5, -0.03), at(0, -0.035), at(-0.5, -0.03)]
    tube(ring, 0.013, m, 12, closed=True, res=3)
    bm = bmesh.new()
    rows, cols = 40, 10
    for i in range(rows):
        v0 = (i + 0.16) / rows
        v1 = v0 + 0.62 / rows
        prev = None
        for c in range(cols + 1):
            u = (c / cols * 2 - 1) * 0.985
            pair = [bm.verts.new(P(*at(u, v))) for v in (v0, v1)]
            if prev:
                bm.faces.new((prev[0], pair[0], pair[1], prev[1]))
            prev = pair
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.002)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    finish(bm, "weave", m, (0, 0, 0), 0, "vc", 40)
    # the spine behind it, and the pad that holds the small of the back
    tube([(0, 0.37, -0.12), (0, 0.4, -0.3), (0, 0.55, -0.335), (0, 0.72, -0.35), (0, 0.84, -0.355)], 0.016, "den-steel", 14, res=5)
    box(0.3, 0.06, 0.025, (0, 0.64, -0.312), m, 0.01)
    box(0.36, 0.03, 0.02, (0, 0.84, -0.34), "den-steel", 0.008)
    for s in (-1, 1):
        x = s * 0.3
        tube([(s * 0.1, 0.36, -0.03), (s * 0.24, 0.36, -0.03), (x, 0.4, -0.035), (x, 0.5, -0.04), (x, 0.645, -0.04)], 0.016, m, 14, res=5)
        box(0.085, 0.028, 0.25, (x - s * 0.01, 0.66, 0.0), m, 0.013)

# ── cabinet and books ──

def cabinet():
    """Three drawers beside two open shelves, on castors; a folding lamp on top."""
    w, h, d, m, t = 0.75, 0.665, 0.45, "den-white", 0.018
    b = 0.055
    L, mid = -w / 2, -0.03
    box(w + 0.01, 0.02, d + 0.008, (0, 0.71, 0), m, 0.003)
    box(w, t, d, (0, b + t / 2, 0), m, 0.002)
    for x in (L + t / 2, mid, -L - t / 2):
        box(t, h - 0.02, d, (x, b + (h - 0.02) / 2, 0), m, 0.002)
    box(w - 0.02, h - 0.03, 0.01, (0, b + h / 2, -d / 2 + 0.01), m)
    box(-L - mid - t, t, d - 0.03, ((mid - L) / 2, 0.4, 0.0), m, 0.002)
    y = b + 0.006
    for hh in (0.31, 0.155, 0.155):  # each drawer has a scooped notch for a pull
        box(mid - L - 0.004, hh, t, ((L + mid) / 2, y + hh / 2, d / 2 + t / 2 + 0.001), m, 0.0025)
        nx, ny = (L + mid) / 2 + 0.03, y + hh - 0.0085
        loft([((nx, ny, d / 2 + t + 0.0016 + k), (1, 0, 0), (0, 1, 0), 0.055, 0.0085, 5) for k in (-0.002, 0)], "den-plastic", 20, smooth=30)
        y += hh + 0.006
    for sx in (-1, 1):
        for sz in (-1, 1):
            rod((sx * 0.31 - 0.011, 0.025, sz * 0.16), (sx * 0.31 + 0.011, 0.025, sz * 0.16), 0.025, "den-plastic", 20, 0.004)
            box(0.03, 0.03, 0.03, (sx * 0.31, 0.043, sz * 0.16), "den-plastic", 0.004)
    # papers and folders lying on the shelves, larger ones at the bottom
    bm, uv = page_mesh()
    rr = random.Random(4)
    cx = (mid - L) / 2
    for y0, n in ((b + t, 9), (0.4 + t / 2, 7)):
        y = y0 + 0.001
        for i in range(n):
            t_ = rr.choice((0.006, 0.01, 0.016, 0.022))
            lying(bm, uv, (cx + rr.uniform(-0.015, 0.015), y, 0.03 + rr.uniform(-0.02, 0.02)), 0.24 - i * 0.008, 0.29 - i * 0.012, t_, rr.uniform(-0.09, 0.09), rr.choice((1, 6, 14, 28, 10, 24, 15, 2)))
            y += t_ + 0.0008
    # on top: two books and the green tray
    y = 0.721
    for i, (w_, d_, t_, c) in enumerate(((0.25, 0.18, 0.012, 10), (0.24, 0.17, 0.026, 4), (0.23, 0.16, 0.02, 24), (0.21, 0.15, 0.014, 20))):
        lying(bm, uv, (0.22, y, 0.02), d_, w_, t_, 1.5 + 0.12 * (i % 3 - 1), c)
        y += t_ + 0.0008
    books_done(bm, "papers")
    tx, tz = -0.24, 0.1
    box(0.19, 0.005, 0.14, (tx, 0.7235, tz), "moss", 0.002, 0.15, 1)
    for (ax, az, w_, rx, rz) in ((0, 0.075, 0.196, -0.1, 0), (0, -0.075, 0.196, 0.1, 0), (0.099, 0, 0.146, 0, 0.1), (-0.099, 0, 0.146, 0, -0.1)):
        c_, s_ = math.cos(0.15), math.sin(0.15)
        o = box(w_ if not rz else 0.004, 0.032, 0.004 if not rz else w_, (0, 0, 0), "moss", 0.0015, seg=1)
        o.matrix_basis = Matrix.Translation(P(tx + ax * c_ + az * s_, 0.738, tz - ax * s_ + az * c_)) @ Matrix.Rotation(0.15, 4, "Z") @ Matrix.Rotation(rx, 4, "X") @ Matrix.Rotation(rz, 4, "Y")
    folding_lamp(-0.04, 0.721, -0.03)

def folding_lamp(x, y, z):
    """Flat base, two bars, and a long flat head with its light underneath."""
    m = "den-steel"
    box(0.1, 0.014, 0.17, (x, y + 0.007, z), m, 0.005)
    a, b, c, e = (x, y + 0.03, z - 0.05), (x + 0.03, y + 0.31, z - 0.06), (x - 0.01, y + 0.36, z - 0.01), (x - 0.2, y + 0.49, z + 0.24)
    for p in (a, b):
        rod((p[0], p[1], p[2] - 0.016), (p[0], p[1], p[2] + 0.016), 0.014, m, 24, 0.002)
    bar(a, b, 0.02, 0.011, m, up=(1, 0, 0))
    bar(b, c, 0.02, 0.011, m, up=(1, 0, 0))
    bar(c, e, 0.038, 0.012, m, 0.004, up=(0, 1, 0))
    n = Vector((0.12, -0.99, 0.0)) * 0.0075
    lo, hi = Vector(c).lerp(Vector(e), 0.25) + n, Vector(c).lerp(Vector(e), 0.96) + n
    bar(tuple(lo), tuple(hi), 0.026, 0.002, "led", 0, up=(0, 1, 0))
    # in the room's own coordinates: the light is placed with the rest
    mid = Vector(lo).lerp(Vector(hi), 0.5)
    light("SPOT", (mid[0], mid[1] - 0.02, mid[2]), 34.0, WARM, 0.05, (mid[0] - 0.45, 0.0, mid[2] + 0.02), spot=2.4)
    light("POINT", (mid[0], mid[1] - 0.04, mid[2]), 3.0, WARM, 0.05)

def page_mesh():
    bm = bmesh.new()
    return bm, bm.loops.layers.uv.new("UVMap")

def books_done(bm, name):
    return finish(bm, name, "den-books", (0, 0, 0), 0, "lm", 40, uv=False)

CELL = lambda i: ((i % 8) / 8, 1 - (i // 8 + 1) / 4)

def volume(bm, uv, M, t, h, d, c):
    """One book standing on its tail: t across (x), h up, d back from the spine at
    z 0 towards -z. Boards round a rounded spine, and the pages set in from them."""
    cu, cv = CELL(c)
    def face(pts, uvs):
        f = bm.faces.new([bm.verts.new(M @ P(*p)) for p in pts])
        for l, (a, b) in zip(f.loops, uvs):
            l[uv].uv = (cu + (0.03 + 0.94 * a) / 8, cv + (0.01 + 0.98 * b) / 4)
    k, bow = 0.0022, min(0.005, t * 0.2)
    n = 5
    out = [(-t / 2, -d)] + [(-t / 2 + t * i / n, -bow * (1 - math.sin(i / n * math.pi))) for i in range(n + 1)] + [(t / 2, -d)]
    inn = [(-t / 2 + k, -d)] + [(-t / 2 + k + (t - 2 * k) * i / n, -bow * (1 - math.sin(i / n * math.pi)) - k) for i in range(n + 1)] + [(t / 2 - k, -d)]
    us = [0.02] + [i / n for i in range(n + 1)] + [0.98]
    for i in range(len(out) - 1):
        (x0, z0), (x1, z1) = out[i], out[i + 1]
        u0, u1 = us[i], us[i + 1]
        if i in (0, len(out) - 2):  # the boards are plain
            u0, u1 = 0.04, 0.05
            face([(x0, 0, z0), (x1, 0, z1), (x1, h, z1), (x0, h, z0)], [(u0, 0.27), (u1, 0.27), (u1, 0.28), (u0, 0.28)])
        else:
            face([(x0, 0, z0), (x1, 0, z1), (x1, h, z1), (x0, h, z0)], [(u0, 0), (u1, 0), (u1, 1), (u0, 1)])
        for y in (0, h):
            (a0, b0), (a1, b1) = inn[i], inn[i + 1]
            q = [(x0, y, z0), (x1, y, z1), (a1, y, b1), (a0, y, b0)]
            face(q if y == 0 else q[::-1], [(0.04, 0.27)] * 4)
    for s in (0, -1):  # fore edges of the boards
        (x0, z0), (a0, b0) = out[s], inn[s]
        q = [(x0, 0, z0), (a0, 0, z0), (a0, h, z0), (x0, h, z0)]
        face(q if s == 0 else q[::-1], [(0.04, 0.27)] * 4)
    cu, cv = CELL(31)
    a, y0, y1, zf, zb = t / 2 - k, 0.003, h - 0.003, -bow - k, -d + 0.004
    face([(-a, y1, zf), (a, y1, zf), (a, y1, zb), (-a, y1, zb)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    face([(-a, y0, zb), (a, y0, zb), (a, y0, zf), (-a, y0, zf)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    face([(a, y0, zb), (-a, y0, zb), (-a, y1, zb), (a, y1, zb)], [(0, 0), (1, 0), (1, 1), (0, 1)])

def lying(bm, uv, at, w, h, t, turn, c, tilt=0.0, up=0):
    """A book on its side: h across, w back from the spine, t high; `up` turns
    the pages to the front instead of the spine."""
    lay = Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Translation(P(0, -h / 2, 0))
    centre = Matrix.Rotation(math.pi if up else 0, 4, "Z") @ Matrix.Translation(P(0, 0, w / 2)) @ Matrix.Translation(P(0, t / 2, 0)) @ lay
    volume(bm, uv, Matrix.Translation(P(*at)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tilt, 4, "X") @ centre, t, h, w, c)

def bookcase():
    """It turns: four stacks of shelves round a post, each open on one side and
    slatted on the other, so every face shows spines beside covers behind bars."""
    m, a, top, n = "den-white", 0.19, 1.6, 6
    base = 0.09
    step = (top - base) / n
    cyl(0.15, 0.02, (0, 0.01, 0), m, 40, 0.004)
    cyl(0.05, 0.06, (0, 0.045, 0), m, 24)
    cyl(0.016, top - base, (0, (top + base) / 2, 0), m, 16)
    for i in range(n + 1):
        last = i == n
        e = 0.215 if last else a - 0.002
        box(e * 2, 0.022 if last else 0.014, e * 2, (0, base + i * step + (0.004 if last else 0), 0), m, 0.006 if last else 0.002, seg=3 if last else 1, bake="lm")
    bm, uv = page_mesh()
    rr = random.Random(11)
    k, bright = 0, [2, 0, 12, 10, 4, 7, 14, 3, 1, 19, 8, 6, 29, 9, 20, 11, 18, 24, 16, 23, 25, 13, 5, 30, 17, 27, 26, 22]
    for q in range(4):
        R = Matrix.Rotation(q * math.pi / 2, 4, "Z")
        def put(o):
            o.matrix_basis = R @ o.matrix_basis
        for i in range(4):  # the bars over the left half of this face
            x = -a + 0.014 + i * 0.0535
            put(box(0.026, top - base, 0.011, (x, (top + base) / 2, a + 0.004), m, 0.002, seg=1))
        put(box(0.022, top - base, 0.011, (a - 0.007, (top + base) / 2, a + 0.004), m, 0.002, seg=1))
        for i in range(1, n):  # and a rail at every shelf, pinned with brass
            y = base + i * step
            put(box(0.187, 0.02, 0.006, (-a + 0.0945, y, a + 0.0125), m, 0.0015, seg=1))
            for x in (-a + 0.014, -a + 0.1745):
                o = cyl(0.0035, 0.002, (x, y, a + 0.016), "brass", 10, euler=(math.pi / 2, 0, 0))
                put(o)
        for i in range(n):
            y0 = base + i * step + 0.0072
            x, end = 0.012, a - 0.026 - rr.choice((0, 0, 0.02, 0.05))
            while True:
                t = rr.choice((0.016, 0.02, 0.024, 0.03, 0.036))
                if x + t > end:
                    break
                h = min(step - 0.024, rr.uniform(0.17, 0.236))
                volume(bm, uv, R @ Matrix.Translation(P(x + t / 2, y0, a - 0.012 - rr.uniform(0, 0.008))), t, h, rr.uniform(0.125, 0.14), bright[k % len(bright)])
                k += 1
                x += t + 0.0009
    books_done(bm, "bookcase")
    placed((0, top + 0.02, 0), 0.0, sculpture)

def sculpture():
    """Bent steel: a long curve that carries a plate, and an arm reaching from it."""
    m = "den-steel"
    box(0.13, 0.008, 0.09, (0, 0.0, 0), m, 0.002)
    tube([(0.06, 0.0, 0.0), (0.075, 0.06, 0.0), (0.105, 0.15, 0.0), (0.095, 0.23, 0.0), (0.04, 0.262, 0.0), (0.005, 0.262, 0.0)], 0.0085, m, 16, res=8)
    o = box(0.088, 0.1, 0.006, (0, 0, 0), m, 0.002)
    o.matrix_basis = Matrix.Translation(P(0.045, 0.275, 0.012)) @ Matrix.Rotation(0.35, 4, "Y") @ Matrix.Rotation(-0.25, 4, "X")
    tube([(0.045, 0.262, 0.0), (0.02, 0.215, 0.012), (-0.03, 0.2, 0.016), (-0.075, 0.185, 0.01), (-0.098, 0.22, 0.0), (-0.09, 0.275, 0.0), (-0.055, 0.3, 0.0), (-0.03, 0.29, 0.0)], 0.0085, m, 14, res=8)
    lathe(ball(0.015, 10), (-0.022, 0.288, 0.0), m, 20)
    lathe(ball(0.016, 10), (0.02, 0.215, 0.012), m, 20)
    tube([(-0.075, 0.187, 0.01), (-0.07, 0.12, 0.01), (-0.052, 0.05, 0.006), (-0.045, 0.0, 0.0)], 0.0075, m, 12, res=6)
    for i in range(5):  # a knot of small links where the arm turns
        t = i / 5 * math.tau
        lathe(ball(0.0105, 8), (-0.077 + 0.013 * math.cos(t), 0.178 + 0.015 * math.sin(t), 0.016 + 0.006 * math.sin(t * 2)), m, 14)

def zigzag():
    """One bent sheet of dark wood that folds back and forth up a narrow plank,
    each fold a sloping shelf."""
    w, t, n, step, deep, fall = 0.2, 0.013, 6, 0.185, 0.17, 0.062
    y0 = 0.055
    line = []
    for i in range(n):
        line += [(deep, y0 + i * step + fall), (0.0, y0 + i * step)]
    line.append((deep, y0 + n * step + fall))
    line.append((0.0, y0 + n * step))
    # offset both sides of the line, mitred at each fold
    def offset(d):
        out = []
        for i, p in enumerate(line):
            segs = [(line[j], line[j + 1]) for j in (i - 1, i) if 0 <= j < len(line) - 1]
            ns = []
            for a, b in segs:
                v = Vector((b[0] - a[0], b[1] - a[1])).normalized()
                ns.append(Vector((-v.y, v.x)))
            if len(ns) == 1:
                q = ns[0] * d
            else:
                s = (ns[0] + ns[1]).normalized()
                q = s * min(abs(d) / max(0.35, abs(s.dot(ns[0]))), abs(d) * 2.6) * math.copysign(1, d)
            out.append((p[0] + q.x, p[1] + q.y))
        return out
    A, B = offset(t / 2), offset(-t / 2)
    bm = bmesh.new()
    vs = [[bm.verts.new(P(x, y, z)) for x in (-w / 2, w / 2) for z, y in (a, b)] for a, b in zip(A, B)]
    for p, q in zip(vs, vs[1:]):
        for i, j in ((0, 1), (1, 3), (3, 2), (2, 0)):
            bm.faces.new((p[i], p[j], q[j], q[i]))
    for e in (vs[0], vs[-1]):
        bm.faces.new((e[0], e[1], e[3], e[2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_length() > 0.02], offset=0.0016, segments=1, profile=0.5, affect="EDGES")
    o = finish(bm, "zigzag", "den-wood", P(0, 0, -0.06), 0, "lm", 30)
    box(0.11, y0 + n * step, 0.014, (0, (y0 + n * step) / 2, -0.075), "den-wood", 0.002)
    box(w, 0.016, 0.21, (0, 0.008, 0.03), "den-wood", 0.002)
    # books lying down the slope of each shelf, and a few on their edge at the top
    slope = math.atan2(fall, deep)
    bm, uv = page_mesh()
    rr = random.Random(23)
    tones = [2, 10, 11, 0, 4, 20, 8, 25, 1, 6, 29, 15, 19, 14, 27, 3, 23, 5]
    k = 0
    for i in range(n):
        lift = t / 2 + 0.001
        for j in range((3, 2, 3, 2, 3, 2)[i]):
            th = rr.choice((0.014, 0.018, 0.024))
            d = 0.125 - 0.012 * j
            # measured up the slope from the fold, square to it
            along = 0.062 + 0.02 * j + d / 2 + lift * 0.32
            z = -0.06 + along * math.cos(slope) - lift * math.sin(slope)
            y = y0 + i * step + along * math.sin(slope) + lift * math.cos(slope)
            lying(bm, uv, (0, y, z), d, 0.178 - 0.01 * rr.random(), th, rr.uniform(-0.03, 0.03), tones[k % len(tones)], tilt=-slope, up=rr.random() < 0.4)
            lift += th + 0.0008
            k += 1
    x = -0.085
    for i in range(6):
        th = (0.018, 0.026, 0.014, 0.022, 0.03, 0.016)[i]
        M = Matrix.Translation(P(x + th / 2, y0 + n * step + t * 0.55 + 0.03, 0.065)) @ Matrix.Rotation(-slope, 4, "X") @ Matrix.Rotation(-0.05 - 0.012 * i, 4, "Y")
        volume(bm, uv, M, th, 0.15 + 0.012 * (i * 5 % 4), 0.1, (13, 21, 5, 17, 10, 28)[i])
        x += th + 0.004
    books_done(bm, "tower")

def den_rug(w, d, at, rot=0):
    before = set(bpy.data.objects)
    rug(w, d, at, rot)
    for o in bpy.data.objects:
        if o not in before:
            o.data.materials.clear()
            o.data.materials.append(material("den-rug"))
