"""Shapes only the front hall and the kitchen use. Positions as in kit.py."""
from common import *

rng = random.Random(23)
# where each flat colour is in the entry-paint texture; art-entrykitchen.mjs draws it
SWATCH = ("red", "white", "mustard", "orange", "skin", "robe", "navy", "slate",
          "hair", "ink", "frost", "coffee", "spoon", "cream", "leaf", "cheese")

def paint(ob, name):
    """Give all of it one flat colour from the shared texture."""
    i = SWATCH.index(name)
    lay = ob.data.uv_layers.get("UVMap") or ob.data.uv_layers.new(name="UVMap")
    lay.data.foreach_set("uv", [(i % 4 + 0.5) / 4, 1 - (i // 4 + 0.5) / 4] * len(ob.data.loops))
    return ob

def gather(obs, at, rot=0, scale=1):
    """Turn and place things modelled round the origin, as one."""
    M = Matrix.Translation(P(*at)) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Scale(scale, 4)
    for o in obs:
        o.matrix_basis = M @ o.matrix_basis

def span(x0, x1, y0, y1, z0, z1, mat, r=0.003, seg=1, bake="lm"):
    """A box given by its sides."""
    return box(x1 - x0, y1 - y0, z1 - z0, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mat, r, seg=seg, bake=bake)

def wood(x0, x1, y0, y1, z0, z1, r=0.0015, seg=1):
    """Veneered, its grain always upright."""
    ob = span(x0, x1, y0, y1, z0, z1, "kitchen-cupboard", r, seg)
    t, a, b = MATS["kitchen-cupboard"]["tile"], rng.random(), rng.random()
    me = ob.data
    uv = me.uv_layers["UVMap"].data
    for p in me.polygons:
        n = [abs(c) for c in p.normal]
        ax = n.index(max(n))
        i, j = ((1, 2), (0, 2), (0, 1))[ax]
        for l in p.loop_indices:
            c = me.vertices[me.loops[l].vertex_index].co
            uv[l].uv = (c[i] / t + a, c[j] / t + b)
    return ob

def disc(r, h, at, mat, n=20, c=0.002):
    """A short cylinder, its top edge eased and nothing underneath. at is its middle."""
    return lathe([(r, -h / 2), (r, h / 2 - c), (r - c, h / 2), (0, h / 2)], at, mat, n)

AXIS = {"y": None, "x": (0, math.pi / 2, 0), "z": (math.pi / 2, 0, 0)}

def pull(x, y, z, L, along="y", out=(0, -1)):
    """A steel bar handle on two posts. x, y, z is on the door; out is (x, z)."""
    ox, oz = out
    d = 0.03
    cyl(0.0058, L, (x + ox * d, y, z + oz * d), "kitchen-steel", 10, euler=AXIS[along])
    for s in (-1, 1):
        k = s * (L / 2 - 0.022)
        at = (x + ox * d / 2 + (k if along == "x" else 0), y + (k if along == "y" else 0), z + oz * d / 2 + (k if along == "z" else 0))
        cyl(0.004, d, at, "kitchen-steel", 8, euler=AXIS["x" if ox else "z"])

def ring_mesh(rings, mat, name, caps=True, bake="vc", smooth=50, uv=False, closed=False):
    """Skin over rings of points, each the same count, in kit's coordinates."""
    bm = bmesh.new()
    if not uv:
        bm.loops.layers.uv.new("UVMap")
    vs = [[bm.verts.new(P(*p)) for p in ring] for ring in rings]
    n = len(vs[0])
    for a, b in zip(vs, vs[1:] + (vs[:1] if closed else [])):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if caps and not closed:
        bm.faces.new(vs[0]); bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, name, mat, (0, 0, 0), 0, bake, smooth, uv=uv)

def smooth_path(pts, k=6):
    """Catmull-Rom through the points."""
    p = [Vector(q) for q in pts]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for j in range(k):
            t = j / k
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-2]]

def sweep(pts, r, mat, n=10, name="sweep", flat=1.0):
    """A round bar along the points; r is one radius, or one for each."""
    pts = [Vector(p) for p in pts]
    rs = r if isinstance(r, (list, tuple)) else [r] * len(pts)
    t = [(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized() for i in range(len(pts))]
    u = t[0].orthogonal().normalized()
    rings = []
    for p, d, rr in zip(pts, t, rs):
        u = (u - d * u.dot(d)).normalized()
        w = d.cross(u)
        rings.append([p + (u * math.cos(a) + w * math.sin(a) * flat) * rr for a in (i / n * math.tau for i in range(n))])
    return ring_mesh(rings, mat, name)

def outline(corners, k=6):
    """A polygon from (a, b, radius) corners, the corners rounded."""
    out, n = [], len(corners)
    for i, (a, b, r) in enumerate(corners):
        p, q, s = Vector((a, b)), Vector(corners[i - 1][:2]), Vector(corners[(i + 1) % n][:2])
        if r <= 0:
            out.append(p)
            continue
        u, v = (q - p).normalized(), (s - p).normalized()
        half = math.acos(max(-1, min(1, u.dot(v)))) / 2
        d = r / math.tan(half)
        c = p + (u + v).normalized() * (r / math.sin(half))
        e0, e1 = p + u * d - c, p + v * d - c
        th = math.pi - 2 * half
        sgn = 1 if e0.x * e1.y - e0.y * e1.x > 0 else -1
        for j in range(k + 1):
            x = sgn * th * j / k
            out.append(c + Vector((e0.x * math.cos(x) - e0.y * math.sin(x), e0.x * math.sin(x) + e0.y * math.cos(x))))
    return [(p.x, p.y) for p in out]

def sheet(shape, thick, at, mat, bevel=0.002, hole=None, stand=False, turn=0, bake="lm", seg=2, name="sheet"):
    """A flat shape with a thickness. Lying, the shape is in (x, z) from `at` and it
    rises; standing, it is in (x, y) and goes back from `at` towards +z, or
    towards +x with a quarter turn."""
    bm = bmesh.new()
    edges = []
    for loop in [shape] + ([hole] if hole else []):
        vs = [bm.verts.new((a, b if stand else -b, 0)) for a, b in loop]
        edges += [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    if hole:
        bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    else:
        bm.faces.new(list(bm.verts))
    top = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])["geom"]
    bmesh.ops.translate(bm, vec=(0, 0, thick), verts=[g for g in top if isinstance(g, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        bm.normal_update()
        rim = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle() > 1.2 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=rim, offset=bevel, segments=seg, profile=0.5, affect="EDGES")
    return finish(bm, name, mat, P(*at), 0, bake, 40, euler=(math.pi / 2, 0, turn) if stand else None)

def moulding(path, prof, put, mat, name="moulding"):
    """A moulded strip with mitred corners. The path is flat, the profile is
    (out to the right of the path, depth) and put() stands each point in the room."""
    p = [Vector(q) for q in path]
    rings = []
    for i, q in enumerate(p):
        dirs = [(b - a).normalized() for a, b in ([(p[i - 1], q)] if i else []) + ([(q, p[i + 1])] if i < len(p) - 1 else [])]
        ns = [Vector((d.y, -d.x)) for d in dirs]
        m = ns[0] if len(ns) == 1 else (ns[0] + ns[1]) / (1 + ns[0].dot(ns[1]))
        rings.append([put(*(q + m * o), d) for o, d in prof])
    # flat ends and hard mitres: a ring's own edges stay straight
    return ring_mesh(rings, mat, name, bake="lm", smooth=30, uv=True)

SKIRT = [(0, 0), (0.016, 0), (0.016, 0.085), (0.012, 0.094), (0.012, 0.104), (0.007, 0.114), (0.007, 0.124), (0, 0.13)]

def base(path):
    """Moulded skirting along (x, z) points, the wall on the left of the way."""
    moulding([(x, -z) for x, z in path], SKIRT, lambda a, b, d: (a, d, -b), "trim")

def blob(at, size, colour, mat="entry-paint", n=16, m=10, shape=None):
    """A ball pulled to (x, y, z) radii; shape(direction) may push it in or out."""
    bm = bmesh.new()
    bm.loops.layers.uv.new("UVMap")
    bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=m, radius=1)
    for v in bm.verts:
        d = Vector((v.co.x, v.co.z, -v.co.y))
        k = shape(d) if shape else 1
        v.co = Vector((d.x * size[0] * k, -d.z * size[2] * k, d.y * size[1] * k))
    return paint(finish(bm, "blob", mat, P(*at), 0, "vc", 180, uv=False), colour)

def plate_switch(at, turn=0, kind="outlet"):
    """A plain white cover plate, facing -z (or -x with a quarter turn)."""
    obs = [paint(box(0.074, 0.118, 0.006, (0, 0, 0), "entry-paint", 0.002, seg=2, bake="vc"), "white")]
    if kind == "outlet":
        for y in (-0.02, 0.02):
            obs.append(paint(box(0.034, 0.028, 0.004, (0, y, -0.003), "entry-paint", 0.0015, seg=1, bake="vc"), "cream"))
            for x in (-0.0065, 0.0065):
                obs.append(paint(box(0.0022, 0.009, 0.002, (x, y + 0.002, -0.0046), "entry-paint", bake="vc"), "ink"))
    else:
        obs.append(paint(box(0.034, 0.068, 0.004, (0, 0, -0.003), "entry-paint", 0.0012, seg=1, bake="vc"), "cream"))
        obs.append(paint(box(0.027, 0.058, 0.006, (0, 0, -0.004), "entry-paint", 0.002, seg=1, bake="vc", euler=(0.06, 0, 0)), "white"))
    gather(obs, at, turn)
