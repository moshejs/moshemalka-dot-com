"""The bedroom and its balcony."""
from common import *

BX, BZ = 1.28, -1.5  # the bed's middle
STAND = (-1.51, F, -1.02)
S3 = lambda t: t * t * (3 - 2 * t)
clamp = lambda v, a=0.0, b=1.0: max(a, min(b, v))

def build():
    skirting(-X + 0.009, BACK, -X + 0.009, 0.31, F)
    skirting(DR, BACK + 0.009, X, BACK + 0.009, F)
    skirting(X - 0.009, BACK, X - 0.009, 0.31, F)
    pierced((-X, DL, DR, X), (0, DT, H2), BACK - 0.14, BACK, "wallBed", F)
    balcony_door(F, open_=True); curtains(F, 2.4, "bed-curtain")
    glass()
    bed()
    for z in (BZ - 1.15, BZ + 1.15):
        bedside(X - 0.26, z)
    book_stack((X - 0.36, F + 0.48, BZ + 1.13), [(0.22, 0.16, 0.026, "moss"), (0.2, 0.15, 0.03, "rust")], 1.4)
    pile_rug(-1.87, 0.33, -2.62, 0.12)
    drawers(1.28, 0.86, 0.48, (-X + 0.262, F, -1.86), math.pi / 2, 2)
    on_the_dresser(F + 0.86)
    television((-X + 0.13, F + 1.56, -1.85))
    drawers(1.5, 0.78, 0.4, (0.8, F, BACK + 0.222), 0, 3)
    snake_plant((0.24, F + 0.78, BACK + 0.2))
    for x in (0.42, 0.8, 1.18):
        frame(0.325, 0.325, (x, F + 1.5, BACK + 0.02), 0, "bed-white", 0.026, 0.013)
    suit_stand(STAND, math.radians(24))
    ceiling_light((-0.3, F + 2.5, -1.4))
    # balcony
    box(3.4, 0.08, 1.4, (DM, F - 0.05, BACK - 0.83), "deck")
    rail(F, BACK - 1.45)
    egg_chair((-1.43, F - 0.01, BACK - 0.76), -0.2)

# --- helpers

def swatch(ob, i):
    """Paints an object one of the plain patches on the bed-print sheet."""
    u, v = (160 + (i % 6) * 64) / 1024, 1 - (288 + i // 6 * 64) / 1024
    for l in ob.data.uv_layers[0].data:
        l.uv = (u, v)
    return ob
YELLOW, BLUE, TEAL, PALE, AMBER, LEATHER, CREAM, INK, WOOD, GREY = range(10)

def sheet(rows, mat, name="sheet", M=None, uv=None, closed=False, smooth=60, bake="vc", solid=0.0, tile=None):
    """A surface through rows of (x, y, z) points, z up, in its own space."""
    bm = bmesh.new()
    lay = bm.loops.layers.uv.new("UVMap")
    V = [[bm.verts.new(p) for p in r] for r in rows]
    n, m = len(rows), len(rows[0])
    t = tile or MATS[mat].get("tile", 1)
    # cloth runs by its own length, so the weave does not stretch
    along = [0.0]
    for j in range(n - 1):
        along.append(along[-1] + (Vector(rows[j + 1][m // 2]) - Vector(rows[j][m // 2])).length)
    wide = max(rows, key=lambda r: sum((Vector(a) - Vector(b)).length for a, b in zip(r, r[1:])))
    across = [0.0]
    for i in range(m - 1):
        across.append(across[-1] + (Vector(wide[i + 1]) - Vector(wide[i])).length)
    if closed:
        across.append(across[-1] + (Vector(wide[0]) - Vector(wide[-1])).length)
    for j in range(n - 1):
        for i in range(m if closed else m - 1):
            k = (i + 1) % m
            vs = (V[j][i], V[j][k], V[j + 1][k], V[j + 1][i])
            if len(set(vs)) < 4:
                continue
            f = bm.faces.new(vs)
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[lay].uv = uv(a / (m if closed else m - 1), b / (n - 1)) if uv else (across[a] / t, along[b] / t)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    ob = finish(bm, name, mat, (0, 0, 0), 0, bake, smooth, uv=False)
    if solid:
        ob.modifiers.clear()
        so = ob.modifiers.new("so", "SOLIDIFY")
        so.thickness, so.offset = solid, 0
    if M is not None:
        ob.matrix_world = M
    return ob

def put(ob, M):
    """Moves something built round the origin to where M says."""
    ob.matrix_world = M @ Matrix.LocRotScale(ob.location, ob.rotation_euler, None)
    return ob

def place(at, rot=0.0):
    return Matrix.Translation(P(*at)) @ Matrix.Rotation(rot, 4, "Z")

def thin(ob, ratio):
    ob.modifiers.new("dec", "DECIMATE").ratio = ratio
    return ob

def glass():
    """Lets the lamps through to what is in the bottles, in renders and the bake."""
    b = next(n for n in material("bed-glass").node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Alpha"].default_value = MATS["bed-glass"]["opacity"]

# --- the bed

def bed():
    # channelled headboard
    for i in range(9):
        cushion(0.12, 1.0, 0.2, (X - 0.07, F + 0.72, BZ - 0.8 + i * 0.2), "headboard", 0.05, 0.008, welt=False, cuts=8, seed=i)
    # what is under the quilt is only there while the cloth falls
    under = [box(2.14, 0.5, 1.72, (BX, F + 0.29, BZ), "bed-white", 0.05),
             cushion(0.44, 0.2, 0.7, (X - 0.42, F + 0.6, BZ - 0.4), "linen", 0.08, 0.05, welt=False),
             cushion(0.44, 0.2, 0.7, (X - 0.42, F + 0.61, BZ + 0.4), "linen", 0.08, 0.05, welt=False, seed=2),
             box(5, 0.02, 4, (0, F - 0.005, BZ), "floor")]
    quilt = drape(2.36, 2.46, (BX - 0.12, F + 0.8, BZ), "bed-quilt", under, 90, 0.024, 0.02, stiff=12, relax=3, slack=0.05)
    # rolls under the throw push it into folds as it lands
    c, s = math.cos(0.45), math.sin(0.45)
    rolls = [tube([(0.66 + c * a - s * b * k, F + 0.6 + h, BZ + 0.12 + s * a + c * b * k) for k in (-1, 1)], r, "linen", 8)
             for a, b, h, r in ((-0.24, 0.3, 0.0, 0.03), (-0.1, 0.36, 0.01, 0.045), (0.05, 0.24, 0.0, 0.028), (0.2, 0.34, 0.01, 0.04))]
    throw = drape(1.12, 0.86, (0.66, F + 0.78, BZ + 0.12), "bed-throw", [quilt, *under, *rolls], 80, 0.02, 0.012, stiff=1, relax=1, slack=0.12, rot=-0.45)
    under += rolls
    for o in under:
        bpy.data.objects.remove(o)
    settle(throw, quilt)
    y = top_of(quilt).ray_cast(P(1.02, F + 1.2, BZ - 0.36), Vector((0, 0, -1)))[0].z
    thin(quilt, 0.45); thin(throw, 0.6)
    skirt(BX - 1.045, X - 0.1, BZ - 0.835, BZ + 0.835, F + 0.012, F + 0.44)
    bee((1.02, y + 0.063, BZ - 0.36), 0.75)  # sunk in a little

def top_of(ob):
    """Something to drop a line onto, to find where a surface is."""
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = ob.evaluated_get(dg).data
    return BVHTree.FromPolygons([ob.matrix_world @ v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])

def settle(cloth, onto):
    """The rolls are gone: lets the edges down, and the folds a little."""
    tree = top_of(onto)
    bm = bmesh.new()
    bm.from_mesh(cloth.data)
    ring = {v for v in bm.verts if v.is_boundary}
    far, seen, k = {v: 0 for v in ring}, set(ring), 0
    while ring:  # how many threads in from the edge
        k += 1
        ring = {e.other_vert(v) for v in ring for e in v.link_edges} - seen
        seen |= ring
        far.update((v, k) for v in ring)
    W = cloth.matrix_world
    inv = W.inverted()
    for v in bm.verts:
        p = W @ v.co
        hit = tree.ray_cast(p + Vector((0, 0, 0.3)), Vector((0, 0, -1)))[0]
        if hit:
            h = max(0.0, p.z - hit.z - 0.008)
            p.z = hit.z + 0.008 + h * (0.12 + 0.6 * S3(clamp(far[v] / 9)))
            v.co = inv @ p
    bm.to_mesh(cloth.data)
    bm.free()

def skirt(x0, x1, z0, z1, y0, y1):
    """White cotton to the floor, on the three sides that show."""
    path = [(x1, z0), (x0, z0), (x0, z1), (x1, z1)]
    pts, run = [], 0.0
    for (ax, az), (bx, bz) in zip(path, path[1:]):
        L = math.hypot(bx - ax, bz - az)
        n = int(L / 0.022)
        nx, nz = (bz - az) / L, -(bx - ax) / L
        for i in range(n):
            pts.append((ax + (bx - ax) * i / n, az + (bz - az) * i / n, nx, nz, run + L * i / n, min(i, n - i) / n * L))
        run += L
    rows = []
    for j in range(7):
        v = j / 6
        row = []
        for x, z, nx, nz, s, edge in pts:
            w = noise.noise(Vector((s * 5.5, v * 0.7, 2))) * 0.034 + noise.noise(Vector((s * 15, v * 0.5, 8))) * 0.013
            off = w * (0.25 + 0.75 * v) * min(1, edge / 0.05 + 0.2) - 0.006
            row.append((x - nx * off, -(z - nz * off), y1 + (y0 - y1) * v))
        rows.append(row)
    sheet(rows[::-1], "bed-white", "skirt")  # this way round it faces out

def bee(at, rot):
    """A round plush bee lying on its front."""
    n, m, rows = 20, 28, []
    for j in range(n + 1):
        t = j / n * math.pi
        rr = math.sin(t) ** 0.82
        row = []
        for i in range(m):
            a = i / m * math.tau
            x, z = math.cos(a) * rr, math.sin(a) * rr
            z = math.copysign(abs(z) ** 0.9, z)
            s = noise.noise(Vector((x * 2, z * 2, t * 1.5))) * 0.008
            row.append((x * (0.155 + s), -math.cos(t) * 0.19, z * (0.095 if z > 0 else 0.075) + 0.012 * math.sin(t)))
        rows.append(row)
    M = place(at, rot)
    # across the sheet is once round, starting at the side; down it is tail to face
    sheet(rows, "bed-print", "bee", M, uv=lambda a, b: (0.5 + 0.5 * (0.004 + 0.992 * a), 1 - 0.5 * (0.004 + 0.992 * b)), closed=True, smooth=180).modifiers.clear()
    for s in (-1, 1):
        w = [[(s * (0.142 + 0.05 * math.sin(t) ** 0.7 * math.cos(a) * 1.1 + 0.03), 0.02 + 0.045 * math.sin(t) * math.sin(a), 0.045 + 0.016 * math.cos(t)) for a in np.linspace(0, math.tau, 22, endpoint=False)] for t in np.linspace(0.01, math.pi - 0.01, 10)]
        swatch(sheet(w, "bed-print", "bee", M, closed=True, smooth=180), CREAM)

def bedside(x, z):
    drawers(0.34, 0.48, 0.38, (x + 0.05, F, z), -math.pi / 2, 1)
    y = F + 0.48
    box(0.13, 0.014, 0.1, (x, y + 0.008, z), "black", 0.003, bake="vc")
    for s in (-1, 1):  # an open rectangle of black metal
        box(0.02, 0.2, 0.02, (x, y + 0.112, z + s * 0.034), "black", 0.003, bake="vc")
    box(0.02, 0.02, 0.088, (x, y + 0.216, z), "black", 0.003, bake="vc")
    cyl(0.005, 0.24, (x, y + 0.335, z), "black", 10)
    # the square cream shade
    a0, a1, y0, y1 = 0.115, 0.098, y + 0.24, y + 0.43
    ring = lambda a, yy: [(x + a, -z + a, yy), (x - a, -z + a, yy), (x - a, -z - a, yy), (x + a, -z - a, yy)]
    sheet([ring(a0, y0), ring(a1, y1), ring(a1 - 0.003, y1), ring(a0 - 0.003, y0), ring(a0, y0)], "shade", "shade", closed=True, smooth=30)
    lathe([(0, 0), (0.007, 0.003), (0.009, 0.01), (0.005, 0.02), (0, 0.022)], (x, y + 0.452, z), "black", 12)
    light("POINT", (x, y + 0.33, z), 28.0, WARM, 0.035)

# --- the rug: cream pile with raised concentric arcs

def pile_rug(x0, x1, z0, z1):
    res = 0.0115
    nx, ny = int((x1 - x0) / res), int((z1 - z0) / res)
    # the same fans are drawn in art-bedroom.mjs, so the grooves are darker too
    A, B = (-0.15, 0.35), (-2.3, -2.9)
    def height(x, z):
        """Two fans of ridges that meet, and plain pile outside them."""
        da, db = math.hypot(x - A[0], z - A[1]), math.hypot(x - B[0], z - B[1])
        def fan(d, r0, step, n):
            if not r0 < d < r0 + step * n:  # eased, or the edge breaks up into splinters
                return 0.5 * S3(clamp(max(r0 - d, d - r0 - step * n) / 0.05))
            return (0.5 - 0.5 * math.cos((d - r0) / step * math.tau)) ** 0.7
        h = fan(da, 0.34, 0.105, 12) if da < 1.6 else fan(db, 0.3, 0.115, 20) * S3(clamp((da - 1.6) / 0.05))
        return 0.006 + 0.02 * h + noise.noise(Vector((x * 26, z * 26, 1))) * 0.0006
    bm = bmesh.new()
    g = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            x, z = x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / ny
            edge = min(i, nx - i, j, ny - j)
            e = noise.noise(Vector((x * 9, z * 9, 7))) * 0.006 if edge == 0 else 0
            row.append(bm.verts.new((x + e, -(z + e), F + (0.001 if edge == 0 else height(x, z)))))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for i in range(nx):
            bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
    lay = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        for l in f.loops:
            l[lay].uv = ((l.vert.co.x - x0) / (x1 - x0), (l.vert.co.y + z1) / (z1 - z0))
    ob = finish(bm, "rug", "bed-rug", (0, 0, 0), 0, "lm", 180, uv=False)
    ob.modifiers.clear()
    thin(ob, 0.5)

# --- white drawers, flat fronts, a shadow gap to pull them by

def drawers(w, h, d, at, rot, cols):
    M = place(at, rot)
    def b(bw, bh, bd, x, y, z, r=0.003, m="bed-white"):
        put(box(bw, bh, bd, (x, y, z), m, r, seg=2), M)
    b(w, 0.022, d, 0, h - 0.011, 0)                    # top
    for s in (-1, 1):
        b(0.018, h - 0.022, d - 0.006, s * (w / 2 - 0.009), (h - 0.022) / 2, -0.003)
    b(w - 0.036, h - 0.06, d - 0.05, 0, (h - 0.022) / 2, -0.02, 0)  # what the gaps show
    rows, y0, y1 = 3, 0.045, h - 0.05
    step = (y1 - y0) / rows
    b(w - 0.036, 0.04, 0.016, 0, 0.02, d / 2 - 0.03, 0.001)
    fw = (w - 0.04) / cols
    for r in range(rows):
        for c in range(cols):
            b(fw - 0.004, step - 0.022, 0.018, -w / 2 + 0.02 + (c + 0.5) * fw, y0 + (r + 0.5) * step - 0.006, d / 2 - 0.013, 0.003)

def bottle(at, rot, w, d, h, juice, cap, cap_h=0.03, round_=False, fill=0.7, neck=0.009, cap_w=None):
    """An unlabelled bottle: glass, what is left in it, a collar and a cap."""
    M = place(at, rot)
    cap_w = cap_w or neck * 2.6
    if round_:
        r = w / 2
        put(lathe([(0, 0), (r * 0.9, 0), (r, 0.005), (r, h * 0.78), (r * 0.9, h * 0.9), (neck, h), (neck, h + 0.004), (0, h + 0.004)], (0, 0, 0), "bed-glass", 24), M)
        swatch(put(lathe([(0, 0.006), (r - 0.006, 0.006), (r - 0.005, 0.01), (r - 0.005, h * fill), (0, h * fill)], (0, 0, 0), "bed-print", 20), M), juice)
    else:
        put(box(w, h, d, (0, h / 2, 0), "bed-glass", 0.005, bake="vc", seg=2), M)
        swatch(put(box(w - 0.01, h * fill, d - 0.01, (0, 0.007 + h * fill / 2, 0), "bed-print", 0.003, bake="vc", seg=2), M), juice)
    put(cyl(neck, 0.012, (0, h + 0.005, 0), "bed-steel", 16), M)
    if round_:
        ob = cyl(cap_w / 2, cap_h, (0, h + 0.011 + cap_h / 2, 0), "bed-print", 24, 0.002)
    else:
        ob = box(cap_w, cap_h, min(cap_w, d * 0.8), (0, h + 0.011 + cap_h / 2, 0), "bed-print", 0.002, bake="vc", seg=2)
    swatch(put(ob, M), cap)

def on_the_dresser(y):
    q = math.pi / 2
    #      x      z     turn  w      d      h     inside  cap
    for x, z, a, w, d, h, j, c, kw in (
        (-2.07, -1.36, 0.1, 0.034, 0.034, 0.085, PALE, GREY, dict(round_=True, cap_h=0.024)),
        (-2.19, -1.42, -0.2, 0.062, 0.03, 0.098, BLUE, INK, dict(cap_h=0.03, cap_w=0.03)),
        (-2.08, -1.50, 0.15, 0.052, 0.052, 0.066, BLUE, WOOD, dict(round_=True, cap_h=0.026, cap_w=0.024, fill=0.45)),
        (-2.25, -1.56, 0.05, 0.078, 0.034, 0.112, YELLOW, INK, dict(cap_h=0.028, cap_w=0.034)),
        (-2.16, -1.64, -0.1, 0.05, 0.03, 0.094, TEAL, WOOD, dict(cap_h=0.026, cap_w=0.03, fill=0.62)),
        (-2.06, -1.73, 0.2, 0.066, 0.026, 0.074, PALE, GREY, dict(cap_h=0.02, cap_w=0.042, fill=0.55)),
        (-2.23, -1.74, -0.05, 0.04, 0.04, 0.09, AMBER, AMBER, dict(round_=True, cap_h=0.03, cap_w=0.03)),
    ):
        bottle((x, y, z), q + a, w, d, h, j, c, **kw)
    alarm_clock((-2.14, y, -2.08), q - 0.22 + 0.45)

def alarm_clock(at, rot):
    M = place(at, rot)
    w, d = 0.125, 0.05
    for s in (-1, 1):
        put(cyl(0.007, 0.012, (s * 0.04, 0.006, 0), "brass", 12), M)
        put(cyl(0.008, 0.012, (s * 0.03, w + 0.016, 0), "brass", 16, 0.002), M)
    # a slab with well rounded corners, standing on edge
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, w), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) > d / 2], offset=0.022, segments=6, profile=0.5, affect="EDGES")
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > 1], offset=0.004, segments=2, profile=0.5, affect="EDGES")
    swatch(put(finish(bm, "clock", "bed-print", P(0, w / 2 + 0.01, 0), 0, "vc", 40), M), INK)
    face = [[(r * math.cos(a), -d / 2 - 0.0012, w / 2 + 0.01 + r * math.sin(a)) for a in np.linspace(0, math.tau, 32, endpoint=False)] for r in (0.0004, 0.024, 0.048)]
    ob = sheet(face, "bed-print", "clock", M, closed=True)
    for l in ob.data.loops:
        c = ob.data.vertices[l.vertex_index].co
        ob.data.uv_layers[0].data[l.index].uv = (0.125 + c.x / 0.049 * 0.112, 0.875 + (c.z - w / 2 - 0.01) / 0.049 * 0.112)
    rim = [(0.0495 * math.cos(a), w / 2 + 0.01 + 0.0495 * math.sin(a), d / 2 + 0.001) for a in np.linspace(0, math.tau, 24, endpoint=False)]
    put(tube(rim, 0.0022, "brass", 8, closed=True, res=2), M)
    ring = [(0.02 * math.cos(a), w + 0.038 + 0.02 * math.sin(a), 0) for a in np.linspace(0, math.tau, 16, endpoint=False)]
    put(tube(ring, 0.0024, "brass", 8, closed=True, res=2), M)
    put(cyl(0.006, 0.014, (0, w + 0.016, 0), "brass", 12), M)

def television(at):
    """Off, on an arm, tipped down toward the bed."""
    M = Matrix.Translation(P(*at)) @ Matrix.Rotation(math.pi / 2, 4, "Z") @ Matrix.Rotation(math.radians(9), 4, "X")
    put(box(1.23, 0.7, 0.028, (0, 0, 0), "black", 0.005), M)
    put(box(1.212, 0.674, 0.003, (0, 0.006, 0.0145), "screen", 0.001, seg=1), M)
    put(box(0.8, 0.36, 0.03, (0, -0.1, -0.026), "black", 0.012), M)
    put(box(0.06, 0.012, 0.012, (0, -0.354, 0.004), "black", 0.003, bake="vc"), M)
    box(0.09, 0.07, 0.07, (-X + 0.045, at[1], at[2]), "black", 0.006, bake="vc")
    box(0.012, 0.3, 0.3, (-X + 0.007, at[1], at[2]), "black", 0.003, bake="vc")

def snake_plant(at):
    x, y, z = at
    # the fluted white pot
    prof = [(0.052, 0.0), (0.055, 0.004), (0.066, 0.08), (0.072, 0.112), (0.0745, 0.116), (0.0755, 0.128), (0.073, 0.132), (0.066, 0.131), (0.064, 0.112), (0.0, 0.112)]
    n = 24 * 4
    rows = []
    for k, (r, h) in enumerate(prof):
        flute = 0.0032 if 1 <= k <= 3 else 0
        rows.append([((r - flute * (1 - abs(math.sin(i / n * math.pi * 24)))) * math.cos(i / n * math.tau), (r - flute * (1 - abs(math.sin(i / n * math.pi * 24)))) * math.sin(i / n * math.tau), h) for i in range(n)])
    M = place(at)
    sheet(rows[:8], "ceramic", "pot", M, closed=True, smooth=50)
    swatch(sheet([rows[8], rows[9]], "bed-print", "pot", M, closed=True), WOOD)
    #   where, lean direction, length, width, how far it leans, twist
    for px, pz, a, L, w, lean, tw in ((-0.02, -0.012, 2.6, 0.43, 0.056, 0.05, 0.5), (-0.032, 0.014, 3.6, 0.36, 0.05, 0.075, -0.4), (0.03, 0.008, 0.25, 0.38, 0.044, 0.15, 0.9),
                                      (0.014, -0.022, 1.2, 0.33, 0.04, 0.05, -0.8), (0.004, 0.03, 4.9, 0.21, 0.04, 0.04, 0.2), (0.036, 0.03, 5.6, 0.15, 0.032, 0.03, 0.7)):
        rows = []
        for j in range(17):
            t = j / 16
            half = w / 2 * (0.62 + 0.38 * math.sin(min(1, t * 1.7) * math.pi / 2)) * (1 - clamp((t - 0.45) / 0.55) ** 2.1) + 0.0006
            ang = a + math.pi / 2 + tw * t + (0.4 if j % 2 else 0) * 0
            cx = px + math.cos(a) * lean * t ** 1.7 + 0.006 * math.sin(t * 7 + a)
            cy = -pz + math.sin(a) * lean * t ** 1.7
            row = []
            for i in range(7):
                s = i / 6 * 2 - 1
                cup = 0.3 * half * (s * s) + 0.004 * math.sin(t * 16 + a * 3) * s
                row.append((cx + math.cos(ang) * s * half + math.sin(ang) * cup, cy + math.sin(ang) * s * half - math.cos(ang) * cup, 0.108 + L * t))
            rows.append(row)
        sheet(rows, "bed-print", "leaf", M, uv=lambda u, v: ((3 + 122 * u) / 1024, 1 - (764 - 504 * v) / 1024), smooth=180, solid=0.0025)

def ceiling_light(at):
    x, y, z = at
    lathe([(0.0, 0.0), (0.235, 0.0), (0.24, -0.004), (0.24, -0.05), (0.236, -0.056), (0.19, -0.044), (0.188, -0.036)], at, "bed-steel", 56)
    lathe([(0.0, -0.041), (0.188, -0.039), (0.188, -0.036), (0, -0.036)], at, "shade", 40)
    light("AREA", (x, y - 0.07, z), 44.0, (1, 0.8, 0.6), 1.2, (x, 0, z), 1.4)

# --- the suit stand

def suit_stand(at, rot):
    """Two jackets hung back to back on a turned post, trousers between them."""
    x, y, z = at
    y += 0.021  # it stands on the rug's ridges
    M = place((x, y, z), rot)
    lathe([(0, 0), (0.198, 0), (0.206, 0.005), (0.208, 0.016), (0.2, 0.026), (0.196, 0.034), (0.178, 0.038), (0.172, 0.038)], (x, y, z), "walnut", 64)
    top = [[(r * math.cos(a), r * math.sin(a), h) for a in np.linspace(0, math.tau, 48, endpoint=False)] for r, h in ((0.174, 0.036), (0.172, 0.0395), (0.0005, 0.0395))]
    # lit by its map: by its few corners the light ran out from the middle in a fan
    ob = sheet(top, "bed-print", "marble", M, closed=True, bake="lm")
    for l in ob.data.loops:
        c = ob.data.vertices[l.vertex_index].co
        ob.data.uv_layers[0].data[l.index].uv = (0.375 + c.x / 0.176 * 0.12, 0.875 + c.y / 0.176 * 0.12)
    lathe([(0.03, 0.038), (0.03, 0.043), (0.017, 0.05), (0.0165, 1.17), (0.03, 1.176), (0, 1.176)], (x, y, z), "black", 24)
    # the tray, edged in stitched leather
    lathe([(0, 1.176), (0.108, 1.176), (0.113, 1.18), (0.114, 1.2), (0.111, 1.203), (0.107, 1.2), (0.106, 1.186), (0, 1.185)], (x, y, z), "walnut", 48)
    swatch(lathe([(0.1145, 1.179), (0.1165, 1.181), (0.1165, 1.198), (0.1145, 1.2)], (x, y, z), "bed-print", 48), LEATHER)
    # the bar, a ball at each end
    R, bar = 0.185, 1.085
    put(tube([(-R, bar, 0), (R, bar, 0)], 0.0085, "bed-steel", 12), M)
    for s in (-1, 1):
        put(lathe([(a, b + bar + 0.022) for a, b in ball(0.021, 12)], (s * R, 0, 0), "bed-steel", 24), M)
    # the rails the trousers go over
    for dz in (-0.05, 0.05):
        put(tube([(-0.084, 0.7, dz), (0.084, 0.7, dz)], 0.006, "bed-steel", 10), M)
    trousers(M)
    jacket(M @ Matrix.Translation((R, 0, bar - 0.005)) @ Matrix.Rotation(math.pi / 2, 4, "Z"), "bed-navy", 1)
    jacket(M @ Matrix.Translation((-R, 0, bar - 0.005)) @ Matrix.Rotation(-math.pi / 2, 4, "Z"), "bed-charcoal", 2)

def trousers(M):
    """Folded along the crease and hung over the near rail, both legs together."""
    rows = []
    for j in range(25):
        s = j / 24 * 2 - 1  # down one side, over, down the other
        over = clamp(abs(s) / 0.08)
        z = 0.712 - max(0, abs(s) - 0.08) * (0.56 if s > 0 else 0.49) - (0.012 * over ** 2)
        side = math.copysign(0.019 * math.sin(over * math.pi / 2), s) if s else 0
        row = []
        for i in range(17):
            u = i / 16 * 2 - 1
            f = 0.006 * math.cos(u * math.pi * 2) * abs(s) + 0.005 * noise.noise(Vector((u * 2, s * 3, 1)))
            row.append((u * (0.079 - 0.006 * abs(s)), -(0.05 + side + f), z))
        rows.append(row)
    sheet(rows, "bed-charcoal", "trousers", M, solid=0.012, smooth=180)

def jacket(M, mat, seed):
    """A two-button jacket on a hanger. Its front faces local -y, z is up, and
    the collar is at the origin."""
    HEM, SH = -0.735, 0.2
    def half(z):  # half its width at a height
        return spline(clamp(-z / 0.735), [0, 0.08, 0.25, 0.5, 0.75, 1], [0.186, 0.191, 0.192, 0.177, 0.182, 0.189])
    def deep(z):
        return spline(clamp(-z / 0.735), [0, 0.1, 0.25, 0.5, 0.8, 1], [0.045, 0.068, 0.078, 0.069, 0.07, 0.066])
    def top(x):  # the slope of the shoulder
        t = clamp((abs(x) - 0.055) / (SH - 0.055))
        return -0.022 - 0.052 * t ** 1.15
    def shell(a, v):
        """A point on the body: a goes round from the wearer's side, v down it."""
        c, s = math.cos(a), math.sin(a)
        ux = math.copysign(abs(c) ** 0.72, c)
        zt = top(ux * SH)
        z = zt + (HEM - zt) * v - (0.012 * max(0, -s) * v ** 6)
        w, d = half(z), deep(z)
        close = min(1, (v / 0.16)) ** 0.5  # drawn together along the shoulder seam
        y = math.copysign(abs(s) ** 0.8, s) * d * close
        # it hangs: long soft folds, more of them toward the hem
        fold = 0.007 * noise.noise(Vector((ux * 4.5 + seed * 5, z * 1.1, 2 + (s > 0) * 4))) + 0.0025 * noise.noise(Vector((ux * 13, z * 1.6 + ux * 2, seed)))
        fold *= clamp(v * 3) * (0.6 + 0.6 * v)
        if s > 0:  # the seam down the back, opening into the vent
            fold -= (0.0022 + 0.005 * S3(clamp((v - 0.66) / 0.1))) * math.exp(-(ux / 0.035) ** 2) * clamp(v * 8)
        return (ux * w, y * (1 + fold * 2) + math.copysign(fold, y or 1), z)
    N = 72
    rows = [[shell(i / N * math.tau, v) for i in range(N)] for v in (0, 0.012, 0.03, 0.06, 0.1, 0.15, *np.linspace(0.2, 0.985, 24), 1.0)]
    # turn the hem in, so there is an inside to see
    rows.append([(x * 0.965, y * 0.86, z + 0.004) for x, y, z in rows[-1]])
    rows.append([(x * 0.95, y * 0.82, z + 0.07) for x, y, z in rows[-2]])
    sheet(rows, mat, "jacket", M, closed=True, smooth=180)

    def front(x, z, lift):
        """On the cloth of the front, a little proud of it."""
        zt = top(x)
        v = clamp((z - zt) / (HEM - zt))
        ux = clamp(x / half(z), -0.999, 0.999)
        c = math.copysign(abs(ux) ** (1 / 0.72), ux)
        p = shell(-math.acos(c), v)
        return (x, p[1] - lift, z)
    Q = -0.375  # the top button
    roll = lambda t: 0.056 * (1 - t) ** 0.85 + 0.006  # the edge of the V, neck to button
    # the lining inside the V
    rows = [[front(u * roll(t), -0.03 + (Q + 0.03) * t, 0.0022) for u in np.linspace(-1, 1, 9)] for t in np.linspace(0, 1, 14)]
    sheet(rows, "bed-charcoal", "lining", M, smooth=180)
    for s in (-1, 1):
        # collar, notch and lapel in one leaf, turned back on the chest
        rows = []
        for t in sorted({*np.linspace(0, 1, 34), 0.2, 0.235, 0.25, 0.27, 0.3}):
            wide = np.interp(t, [0, 0.2, 0.235, 0.25, 0.27, 0.3, 0.5, 0.75, 0.93, 1], [0.04, 0.05, 0.047, 0.024, 0.05, 0.078, 0.068, 0.043, 0.016, 0.004])
            drop = np.interp(t, [0, 0.235, 0.27, 0.5, 1], [0, -0.014, 0.012, 0.004, 0])
            z = -0.012 + (Q + 0.012) * t
            row = []
            for i in range(7):
                k = i / 6
                x = roll(t) + wide * k
                lift = 0.004 + 0.009 * math.sin(k * math.pi * 0.62) * (1 - 0.5 * t)
                row.append(front(s * x, min(z + drop * k, top(x) + 0.004), lift))
            rows.append(row if s > 0 else row[::-1])
        sheet(rows, mat, "lapel", M, smooth=50, solid=0.0035)
        # pocket flap, on the slant of the front
        rows = [[front(s * x, -0.478 - 0.006 * (x - 0.07) / 0.1 - h, 0.0045) for x in np.linspace(0.068, 0.172, 8)] for h in (0, 0.012, 0.03, 0.046)]
        sheet(rows if s < 0 else [r[::-1] for r in rows], mat, "pocket", M, smooth=50, solid=0.004)
        sleeve(M, mat, s, SH, seed)
    # the breast pocket is on the wearer's left, which is +x seen from here
    rows = [[front(x, -0.205 + 0.1 * (x - 0.1) - h, 0.004) for x in np.linspace(0.085, 0.16, 6)] for h in (0, 0.02)]
    sheet(rows, mat, "pocket", M, solid=0.003)
    # the front edge, wearer's left over right, curving away below the buttons
    edge = [(-0.006 + 0.0 * t, Q + (-0.5 - Q) * t) for t in np.linspace(0, 1, 9)] + [(-0.006 + 0.075 * t ** 2.4, -0.5 + (HEM + 0.012 + 0.5) * t) for t in np.linspace(0.06, 1, 16)]
    a = [front(x, z, 0.002) for x, z in edge]
    b = [front(x - 0.0035 - 0.052 * clamp((-z - 0.56) / 0.17) ** 2, z, 0.002) for x, z in edge]
    swatch(sheet([a, b], "bed-print", "edge", M, smooth=180), INK)
    for z in (Q - 0.012, Q - 0.112):
        p = front(0.008, z, 0.006)
        swatch(put(cyl(0.0085, 0.004, (0, 0, 0), "bed-print", 14, 0.001), M @ Matrix.Translation(p) @ Matrix.Rotation(math.pi / 2, 4, "X")), INK)
    # the collar standing round the back of the neck
    rows = []
    for h, out in ((-0.03, 0.012), (0.004, 0.0), (0.02, 0.002), (0.016, 0.009), (-0.03, 0.021)):
        rows.append([((0.056 + out) * math.cos(a), (0.036 + out) * math.sin(a) - 0.012, h - 0.018 * (1 - math.sin(a)) * (h > -0.02) - 0.01 * (1 - math.sin(a))) for a in np.linspace(-0.5, math.pi + 0.5, 18)])
    sheet(rows, mat, "collar", M, smooth=180)
    # the wooden hanger's neck, showing in the collar, up to the bar
    put(box(0.05, 0.042, 0.026, (0, -0.013, -0.002), "walnut", 0.009, bake="vc"), M)

def spline(t, at, v):
    """A smooth curve through the values v at the places `at`, never past them."""
    h, d = np.diff(at), np.diff(v) / np.diff(at)
    m = np.concatenate([[d[0]], [0 if a * b <= 0 else 2 * a * b / (a + b) for a, b in zip(d, d[1:])], [d[-1]]])
    i = int(np.clip(np.searchsorted(at, t, "right") - 1, 0, len(h) - 1))
    u = (t - at[i]) / h[i]
    return (1 + 2 * u) * (1 - u) ** 2 * v[i] + u * (1 - u) ** 2 * h[i] * m[i] + u * u * (3 - 2 * u) * v[i + 1] + u * u * (u - 1) * h[i] * m[i + 1]

def sleeve(M, mat, s, sh, seed):
    """Set into the shoulder: it leaves the body sideways, going on with the
    shoulder's slope, rolls over the sleevehead and hangs, pressed flat."""
    # how far along; its outer edge (x, z); its inner edge (x, z), inside the body
    # at first; half its width front to back; and how far forward its middle is
    line = [(0.00, 0.140, -0.048, 0.140, -0.200, 0.050, 0.000), (0.05, 0.172, -0.0585, 0.150, -0.204, 0.060, 0.000),
            (0.10, 0.200, -0.071, 0.158, -0.210, 0.068, 0.000), (0.15, 0.220, -0.090, 0.164, -0.218, 0.073, 0.000),
            (0.20, 0.232, -0.118, 0.168, -0.230, 0.076, -0.001), (0.27, 0.239, -0.165, 0.173, -0.250, 0.077, -0.002),
            (0.36, 0.241, -0.235, 0.180, -0.285, 0.074, -0.004), (0.50, 0.239, -0.345, 0.187, -0.365, 0.067, -0.012),
            (0.65, 0.236, -0.450, 0.189, -0.456, 0.062, -0.024), (0.82, 0.233, -0.560, 0.190, -0.560, 0.057, -0.038), (1.00, 0.230, -0.665, 0.190, -0.665, 0.053, -0.052)]
    col = list(zip(*line))
    def at(t, a):
        """a goes round from the outer edge: a quarter turn is the back of the arm."""
        ox, oz, ix, iz, d, y = (spline(t, col[0], c) for c in col[1:])
        c, q = math.cos(a), math.sin(a)
        c, q = math.copysign(abs(c) ** 0.8, c), math.copysign(abs(q) ** 0.92, q)
        hang = clamp((t - 0.12) / 0.25)
        # two or three long folds down it, and a few short ones inside the elbow
        n = 0.0045 * noise.noise(Vector((c * 0.9 + s * 3, q * 2.2 + seed * 4, t * 2.4))) * hang
        n += 0.0028 * math.sin(t * 46 + q * 2.2 + seed) * math.exp(-((t - 0.56) / 0.09) ** 2) * clamp(-q + 0.35)
        x, z = (ox + ix) / 2 + c * (ox - ix) / 2, (oz + iz) / 2 + c * (oz - iz) / 2
        return (s * (x + c * n * 1.4), y + q * (d + n), z - 0.012 * q * t * (t > 0.3))
    n, ts = 32, [*np.linspace(0, 0.3, 14), *np.linspace(0.33, 1, 26)]
    rows = [[at(t, i / n * math.tau) for i in range(n)][:: s] for t in ts]
    mid = (s * 0.21, -0.052)
    for k, up in ((0.93, 0.0), (0.86, 0.03)):  # the cuff turned in
        rows.append([(mid[0] + (x - mid[0]) * k, mid[1] + (y - mid[1]) * k, z + up) for x, y, z in rows[len(ts) - 1]])
    sheet(rows, mat, "sleeve", M, closed=True, smooth=180)
    for k in range(3):  # cuff buttons, at the back of the arm
        t, a = 0.968 - k * 0.027, 1.02
        p, q = Vector(at(t, a)), Vector(at(t, a + 0.05)) - Vector(at(t, a - 0.05))
        out = Vector((q.y, -q.x, 0)).normalized() * s
        out = out if out.x * s > 0 else -out
        swatch(put(cyl(0.006, 0.003, (0, 0, 0), "bed-print", 12, 0.0008), M @ Matrix.Translation(p + out * 0.0012) @ out.to_track_quat("Z", "Y").to_matrix().to_4x4()), INK)

# --- the hanging chair

def egg_chair(at, rot):
    """A wire egg on a chain, from a post that curves up and over it."""
    M = place(at, rot)
    # the ring it stands on, and the post
    ring = [(0.46 * math.cos(a), 0.022, 0.46 * math.sin(a) + 0.0) for a in np.linspace(0, math.tau, 28, endpoint=False)]
    put(tube(ring, 0.02, "bed-steel", 10, closed=True, res=2), M)
    post = [(0, 0.022, -0.45), (0, 0.2, -0.53), (0, 0.7, -0.6), (0, 1.25, -0.57), (0, 1.68, -0.42), (0, 1.92, -0.2), (0, 1.97, -0.04), (0, 1.94, 0.03)]
    put(tube(post, 0.026, "bed-steel", 16, res=5), M)
    for k in range(9):  # chain, each link turned from the last
        y = 1.915 - k * 0.029
        link = [((0.008 * math.cos(a), y + 0.019 * math.sin(a), 0) if k % 2 else (0, y + 0.019 * math.sin(a), 0.008 * math.cos(a))) for a in np.linspace(0, math.tau, 8, endpoint=False)]
        put(tube(link, 0.0028, "bed-steel", 4, closed=True, res=1), M)
    TOP, LOW = 1.655, 0.36
    def egg(t, a, k=1.0):
        """t from the top down, a round it, 0 to the front."""
        r = 0.43 * math.sin(math.pi * t ** 0.78) ** 0.72 * k
        return (r * math.sin(a), TOP + (LOW - TOP) * t, r * math.cos(a) * 0.95)
    # the opening: narrow at the top, wide where you sit
    def mouth(t):
        return 1.15 * clamp(math.sin(clamp((t - 0.13) / 0.74) ** 1.1 * math.pi)) ** 0.45
    ribs = 22
    for i in range(ribs):
        a = i / ribs * math.tau + math.pi / ribs
        a = a if a <= math.pi else a - math.tau
        run = []
        for t in np.linspace(0.012, 0.985, 24):
            if abs(a) > mouth(t):
                run.append(egg(t, a))
            else:
                if len(run) > 3:
                    put(tube(run, 0.0052, "black", 4, res=1), M)
                run = []
        if len(run) > 3:
            put(tube(run, 0.0052, "black", 4, res=1), M)
    for t in (0.09, 0.2, 0.32, 0.44, 0.56, 0.68, 0.79, 0.89, 0.96):
        m = mouth(t)
        n = 28
        if m > 0.02:
            put(tube([egg(t, a) for a in np.linspace(m, math.tau - m, n)], 0.0046, "black", 4, res=1), M)
        else:
            put(tube([egg(t, a) for a in np.linspace(0, math.tau, n, endpoint=False)], 0.0046, "black", 4, closed=True, res=1), M)
    ts = [0.5 - 0.37 * math.cos(k / 26 * math.pi) for k in range(27)]
    rim = [egg(t, mouth(t), 1.01) for t in ts] + [egg(t, -mouth(t), 1.01) for t in ts[::-1]]
    put(tube(rim, 0.013, "black", 8, closed=True, res=2), M)
    # a round seat and a back that follows the wires, in cream
    n = 28
    seat = [[((r + 0.004 * math.sin(a * 5)) * math.sin(a), -(r * math.cos(a) * 0.95 + 0.02), h) for a in np.linspace(0, math.tau, n, endpoint=False)]
            for r, h in ((0.001, 0.55), (0.2, 0.55), (0.31, 0.565), (0.35, 0.605), (0.342, 0.645), (0.3, 0.68), (0.23, 0.69), (0.12, 0.68), (0.03, 0.655), (0.001, 0.65))]
    sheet(seat, "linen", "cushion", M, closed=True, smooth=180)
    front, back = [], []
    for t in np.linspace(0, 1, 21):
        for side, k0 in ((front, -1), (back, 1)):
            row = []
            for u in np.linspace(-1, 1, 25):
                puff = max(0, (1 - abs(u) ** 3) * (1 - abs(2 * t - 1) ** 3)) ** 0.5
                tuck = 0.03 * sum(math.exp(-((t - c) / 0.035) ** 2 - ((u - e) / 0.07) ** 2) for c, e in ((0.36, -0.36), (0.36, 0.36), (0.66, -0.36), (0.66, 0.36)))  # buttoned
                x, y, z = egg(0.24 + 0.5 * t, math.pi + u * 1.25 * (0.72 + 0.28 * math.sin(t * math.pi * 0.7)), 0.9)
                k = 1 - (0.24 if k0 < 0 else -0.05) * puff + (tuck * 4 if k0 < 0 else 0)
                row.append((x * k, -z * k, y))
            side.append(row)
    sheet(front, "linen", "cushion", M, smooth=180)
    sheet(back[::-1], "linen", "cushion", M, smooth=180)
