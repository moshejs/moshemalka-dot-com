"""Shapes the living room and the hall need that kit.py has no word for: swept
tubes and rails, upholstered pads, and things painted from the living-print
sheet (drawn by art-living.mjs)."""
from common import *

# where each part of the sheet is, in pixels from its top left
SHEET = {
    "cushion": (0, 0, 512, 512), "basket": (512, 0, 512, 256), "coir": (512, 256, 512, 128), "petal": (0, 512, 256, 256),
    "cube0": (256, 640, 128, 128), "cube1": (384, 640, 128, 128), "cube2": (512, 640, 128, 128),
    "crown": (736, 512, 288, 384), "glass": (0, 768, 256, 256), "bamboo": (256, 768, 256, 256), "tissue": (512, 768, 128, 256),
}
SWATCH = ("red", "ink", "blue", "white", "yellow", "plum", "stem", "soil", "steel", "leaf", "straw", "bone")
for _i, _n in enumerate(SWATCH):
    SHEET[_n] = (256 + _i % 6 * 64, 512 + _i // 6 * 64, 64, 64)

def rect(name, pad=5):
    x, y, w, h = SHEET[name]
    return ((x + pad) / 1024, 1 - (y + h - pad) / 1024, (w - 2 * pad) / 1024, (h - 2 * pad) / 1024)

def inr(r, u, v):
    return (r[0] + r[2] * min(1, max(0, u)), r[1] + r[3] * min(1, max(0, v)))

def paint(ob, name):
    """Squeeze whatever UVs an object has into one part of the sheet."""
    lay = ob.data.uv_layers["UVMap"].data
    uv = np.array([l.uv[:] for l in lay])
    lo, span = uv.min(0), np.maximum(uv.max(0) - uv.min(0), 1e-6)
    r = rect(name)
    for l, (u, v) in zip(lay, (uv - lo) / span):
        l.uv = inr(r, u, v)
    return ob

def shape(verts, faces, uvs, mat, smooth=180, bake="vc", name="shape"):
    """A mesh from points in the room's own axes. uvs is one pair per vertex."""
    bm = bmesh.new()
    lay = bm.loops.layers.uv.new("UVMap")
    vs = [bm.verts.new(P(*v)) for v in verts]
    for f in faces:
        if len(set(f)) < 3:
            continue
        bf = bm.faces.new([vs[i] for i in f])
        for l, i in zip(bf.loops, f):
            l[lay].uv = uvs[i]
    return finish(bm, name, mat, (0, 0, 0), 0, bake, smooth, uv=False)

def grid(nx, ny, at=0):
    """Faces of a sheet of (nx+1) by (ny+1) points, row by row."""
    w = nx + 1
    return [(at + j * w + i, at + j * w + i + 1, at + (j + 1) * w + i + 1, at + (j + 1) * w + i) for j in range(ny) for i in range(nx)]

def curve(pts, n, closed=False):
    """n+1 points (n if closed) evenly along a smooth line through pts."""
    p = [Vector(q) for q in pts]
    m = len(p)
    if m == 2 and not closed:
        return [p[0].lerp(p[1], i / n) for i in range(n + 1)]
    get = (lambda i: p[i % m]) if closed else (lambda i: p[max(0, min(m - 1, i))])
    fine = []
    for i in range(m if closed else m - 1):
        a, b, c, d = get(i - 1), get(i), get(i + 1), get(i + 2)
        for k in range(24):
            t = k / 24
            fine.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    fine.append(p[0].copy() if closed else p[-1].copy())
    d = np.cumsum([0] + [(b - a).length for a, b in zip(fine, fine[1:])])
    out = []
    for i in range(n if closed else n + 1):
        w = d[-1] * i / n
        k = min(int(np.searchsorted(d, w, "right")) - 1, len(fine) - 2)
        out.append(fine[k].lerp(fine[k + 1], (w - d[k]) / max(d[k + 1] - d[k], 1e-9)))
    return out

def sweep(pts, r, mat, k=8, n=None, closed=False, part=None, section=None, bake="vc", smooth=60, name="sweep"):
    """A tube along pts. r is a radius or a function of how far along (0 to 1).
    section replaces the round cut with (side, up) points; part paints it."""
    line = [Vector(q) for q in pts] if n is None else curve(pts, n, closed)
    m = len(line)
    k = len(section) if section else k
    rad = r if callable(r) else (lambda t: r)
    tan = []
    for i in range(m):
        a, b = (line[i - 1], line[(i + 1) % m]) if closed else (line[max(0, i - 1)], line[min(m - 1, i + 1)])
        tan.append((b - a).normalized())
    up = Vector((0, 1, 0)) if abs(tan[0].y) < 0.95 else Vector((0, 0, 1))
    nor = (up - tan[0] * up.dot(tan[0])).normalized()
    run, verts, uvs = 0.0, [], []
    size = 2 * math.pi * rad(0.5) if not section else sum((Vector(a) - Vector(b)).length for a, b in zip(section, section[1:] + section[:1]))
    tile = MATS[mat].get("tile", 1)
    for i in range(m):
        if i:
            run += (line[i] - line[i - 1]).length
            nor = (nor - tan[i] * nor.dot(tan[i])).normalized()
        side = tan[i].cross(nor)
        for j in range(k + 1):
            if section:
                a, b = section[j % k]
            else:
                w = j / k * math.tau
                q = rad(i / max(1, m - 1))
                a, b = q * math.cos(w), q * math.sin(w)
            verts.append(line[i] + side * a + nor * b)
            uvs.append(inr(rect(part), i / max(1, m - 1), j / k) if part else (j / k * size / tile, run / tile))
    faces = []
    for i in range(m if closed else m - 1):
        a, b = i * (k + 1), ((i + 1) % m) * (k + 1)
        faces += [(a + j, b + j, b + j + 1, a + j + 1) for j in range(k)]
    if not closed:
        faces.append(tuple(range(k)))
        faces.append(tuple(reversed(range((m - 1) * (k + 1), (m - 1) * (k + 1) + k))))
    ob = shape(verts, faces, uvs, mat, smooth, bake, name)
    weld(ob)
    return ob

def weld(ob, d=1e-5):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=d)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    return ob

def turn(pts, at, mat, n=24, part=None, axis=None, bake="vc", smooth=40, name="turned"):
    """Turned shape from (radius, height) points, painted, about any axis."""
    ax = Vector(axis or (0, 1, 0)).normalized()
    a = (Vector((1, 0, 0)) if abs(ax.x) < 0.8 else Vector((0, 0, 1)))
    a = (a - ax * a.dot(ax)).normalized()
    b = ax.cross(a)
    L = [0.0]
    for p, q in zip(pts, pts[1:]):
        L.append(L[-1] + math.dist(p, q))
    tile = MATS[mat].get("tile", 1)
    verts, uvs = [], []
    for (r, y), l in zip(pts, L):
        for j in range(n + 1):
            w = j / n * math.tau
            verts.append(Vector(at) + ax * y + (a * math.cos(w) + b * math.sin(w)) * r)
            uvs.append(inr(rect(part), j / n, l / L[-1]) if part else (j / n * 0.2 / tile, l / tile))
    ob = shape(verts, grid(n, len(pts) - 1), uvs, mat, smooth, bake, name)
    return weld(ob)

def pad(prof, z0, z1, mat, r=0.05, puff=0.02, piping=True, n=44, mid=6, seed=0, axis="z", caps=(0.72, 0.4, 0.12), pipe_mat=None):
    """Upholstery with one outline all the way along z: rounded at both ends,
    filled out in the middle, piped round the ends. prof is (x, y) points."""
    line = curve([(x, y, 0) for x, y in prof], n, True)
    area = sum(a.x * b.y - b.x * a.y for a, b in zip(line, line[1:] + line[:1]))
    if area < 0:
        line.reverse()
    nor = []
    for i in range(n):
        t = (line[(i + 1) % n] - line[i - 1]).normalized()
        nor.append(Vector((t.y, -t.x, 0)))
    c = sum(line, Vector()) / n
    W = z1 - z0
    st = [(r * (1 - math.cos(math.radians(a))), r * (1 - math.sin(math.radians(a)))) for a in (0, 22, 45, 68, 90)]
    st = st + [(r + (W - 2 * r) * (i + 1) / (mid + 1), 0) for i in range(mid)] + [(W - z, q) for z, q in reversed(st)]
    tile = MATS[mat].get("tile", 1)
    d = [0.0]
    for i in range(n):
        d.append(d[-1] + (line[(i + 1) % n] - line[i]).length)
    verts, uvs = [], []
    def put(p, z, u, v):
        s = noise.noise(Vector((p.x * 6 + seed * 7, p.y * 6, z * 6))) * 0.006 + noise.noise(Vector((p.x * 15, p.y * 15 + seed * 3, z * 9))) * 0.003
        verts.append((p.x + s, p.y + s, z0 + z))
        uvs.append((u / tile, v / tile))
    def ring(z, q, k=1.0, end=False):
        w = (2 * z / W - 1)
        for i in range(n + 1):
            j = i % n
            p = line[j] + nor[j] * (puff * (1 - w ** 4) - q)
            if k != 1:
                p = c + (p - c) * k
            put(p, z, *((p.x, p.y) if end else (z, d[i])))
    for k in reversed(caps):
        ring(0, r, k, True)
    ring(0, r, 1, True)
    for z, q in st:
        ring(z, q)
    ring(W, r, 1, True)
    for k in caps:
        ring(W, r, k, True)
    rows = len(verts) // (n + 1)
    faces = [f for f in grid(n, rows - 1)]
    faces.append(tuple(reversed(range(n))))
    faces.append(tuple(range((rows - 1) * (n + 1), (rows - 1) * (n + 1) + n)))
    ob = weld(shape(verts, faces, uvs, mat, 180, name="pad"))
    if piping:
        for z in (r * 0.12, W - r * 0.12):
            q = r * 0.62
            sweep([(line[j] - nor[j] * (q - 0.002)) + Vector((0, 0, z0 + z)) for j in range(n)], 0.0045, pipe_mat or mat, 5, closed=True, name="piping")
    return ob

def pillow(at, side, up, w, h, d, part, seed=0, n=16):
    """A square cushion: pinched corners, plump middle. side and up are its axes."""
    s, u = Vector(side).normalized(), Vector(up).normalized()
    f = s.cross(u)
    r = rect(part)
    verts, uvs, faces = [], [], []
    for face in (1, -1):
        base = len(verts)
        for j in range(n + 1):
            for i in range(n + 1):
                a, b = 2 * i / n - 1, 2 * j / n - 1
                a, b = math.sin(a * math.pi / 2) * 0.6 + a * 0.4, math.sin(b * math.pi / 2) * 0.6 + b * 0.4
                e = max(0, (1 - a * a) * (1 - b * b))
                x = a * w / 2 * (1 - 0.07 * (1 - b * b))
                y = b * h / 2 * (1 - 0.07 * (1 - a * a))
                q = noise.noise(Vector((a * 1.7 + seed, b * 1.7, face)))
                z = face * d / 2 * e ** 0.42 * (1 + 0.16 * q)
                verts.append(Vector(at) + s * x + u * y + f * z)
                uvs.append(inr(r, (a * face + 1) / 2, (b + 1) / 2))
        faces += grid(n, n, base)
    return weld(shape(verts, faces, uvs, "living-print", 180, name="pillow"))
