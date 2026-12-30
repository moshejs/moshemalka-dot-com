"""Modelling helpers for build.py. Positions are given the way lib/house.ts
gives them (x across, y up, balconies at -z) and converted to Blender's z-up."""
import json, math, os, random
from contextlib import contextmanager
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, noise

ROOT = os.getcwd()
ASSETS = ROOT + "/.house-assets"
# the shared surfaces, then each area's own, whose names start with its prefix
MATS = {}
for _f in ("materials", "materials/entrykitchen", "materials/living", "materials/den", "materials/bedroom"):
    _new = json.load(open(f"{ROOT}/scripts/house/{_f}.json"))
    assert not MATS.keys() & _new.keys(), f"{_f}.json renames {MATS.keys() & _new.keys()}"
    MATS.update(_new)
state = {"zone": "down", "part": ""}
# What moves, by the number each face carries through the bake; lib/opens.ts says
# how. "inside" stays put, but is only seen once something is open, so the bake
# may not leave it out.
PARTS = ("", "inside", "fridge", "freezer", "balcony", "cup-tall", "cup-left", "cup-right", "oven",
         "microwave", "fork", "bread", "sash", "drape-l", "drape-r", "sheer-l", "sheer-r")

@contextmanager
def part(name):
    """Everything made in here belongs to one part."""
    was, state["part"] = state["part"], name
    PARTS.index(name)
    try:
        yield
    finally:
        state["part"] = was
rnd = random.Random(7)

def P(x, y, z):
    return Vector((x, -z, y))

def hexlin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]

def image(path, data=False):
    img = bpy.data.images.load(path, check_existing=True)
    if data:
        img.colorspace_settings.name = "Non-Color"
    return img

def material(name):
    """A material from materials.json, built once."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    d = MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    col = [*hexlin(d["color"]), 1]
    bsdf.inputs["Base Color"].default_value = col
    bsdf.inputs["Roughness"].default_value = d.get("rough", 0.8)
    bsdf.inputs["Metallic"].default_value = d.get("metal", 0)
    def tex(path, data):
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = image(path, data)
        return t
    diff = d.get("diff") or (d["set"] + "-diff" if d.get("map") else None)
    if diff:
        t = tex(f"{ASSETS}/tex/{diff}.jpg", False)
        mul = nt.nodes.new("ShaderNodeMix")
        mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
        mul.inputs["Factor"].default_value = 1
        mul.inputs["B"].default_value = col
        a = [i for i in mul.inputs if i.name == "A" and i.type == "RGBA"][0]
        b = [i for i in mul.inputs if i.name == "B" and i.type == "RGBA"][0]
        b.default_value = col
        nt.links.new(t.outputs["Color"], a)
        nt.links.new([o for o in mul.outputs if o.type == "RGBA"][0], bsdf.inputs["Base Color"])
    if d.get("set"):
        n = tex(f"{ASSETS}/tex/{d['set']}-nor.jpg", True)
        if d.get("repeat"):  # the weave is finer than the drawing on it
            uv, mp = nt.nodes.new("ShaderNodeUVMap"), nt.nodes.new("ShaderNodeMapping")
            uv.uv_map = "UVMap"
            mp.inputs["Scale"].default_value = (*d["repeat"], 1)
            nt.links.new(uv.outputs["UV"], mp.inputs["Vector"])
            nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = d.get("nor", 1)
        nt.links.new(n.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    if d.get("emit"):
        bsdf.inputs["Emission Color"].default_value = [*d["emit"], 1]
        bsdf.inputs["Emission Strength"].default_value = d["power"]
    return m

def tag(ob, bake):
    ob["zone"], ob["bake"], ob["part"] = state["zone"], bake, PARTS.index(state["part"])
    return ob

def finish(bm, name, mat, loc, rot=0, bake="lm", smooth=35, uv=True, euler=None):
    """bmesh (z-up, local) to a tagged object, with metre-scaled box UVs."""
    me = bpy.data.meshes.new(name)
    if uv:
        box_uv(bm, MATS[mat].get("tile", 1) if isinstance(mat, str) else 1)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(material(mat) if isinstance(mat, str) else mat)
    ob.location = loc
    ob.rotation_euler = euler or (0, 0, rot)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth))
    ob.modifiers.new("wn", "WEIGHTED_NORMAL").keep_sharp = True
    return tag(ob, bake)

def box_uv(bm, tile):
    lay = bm.loops.layers.uv.get("UVMap") or bm.loops.layers.uv.new("UVMap")
    co = np.array([v.co for v in bm.verts])
    size = co.max(0) - co.min(0)
    long = int(size.argmax())  # wood grain runs along v, so v follows the longest side
    ou, ov = rnd.random() * 5, rnd.random() * 5
    bm.normal_update()
    for f in bm.faces:
        n = [abs(c) for c in f.normal]
        ax = n.index(max(n))
        a, b = [i for i in range(3) if i != ax]
        if a == long:
            a, b = b, a
        for l in f.loops:
            c = l.vert.co
            l[lay].uv = (c[a] / tile + ou, c[b] / tile + ov)

def box(w, h, d, at, mat, r=0.0, rot=0, seg=3, bake="lm", name="box", euler=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    r = min(r, 0.49 * min(w, h, d))
    if r > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, profile=0.5, affect="EDGES")
    return finish(bm, name, mat, P(*at), rot, bake, 50 if r else 30, euler=euler)

def lathe(pts, at, mat, n=40, bake="vc", name="lathe", scale=1):
    """Turned shape from (radius, height) points."""
    bm = bmesh.new()
    rings = []
    for r, y in pts:
        r, y = r * scale, y * scale
        rings.append([bm.verts.new((r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau), y)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, name, mat, P(*at), 0, bake, 40)

def cyl(r, h, at, mat, n=40, bevel=0.0, bake="vc", r2=None, euler=None, name="cyl"):
    r2 = r if r2 is None else r2  # r2 is the top radius
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r2, depth=h)
    if bevel:
        rim = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=rim, offset=bevel, segments=3, profile=0.5, affect="EDGES")
    return finish(bm, name, mat, P(*at), 0, bake, 40, euler=euler)

def tube(points, r, mat, n=12, bake="vc", closed=False, name="tube", res=8):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = "3D", r, max(1, n // 4), res
    sp = cu.splines.new("NURBS" if len(points) > 3 else "POLY")
    sp.points.add(len(points) - 1)
    for s, p in zip(sp.points, points):
        s.co = (*P(*p), 1)
    sp.use_cyclic_u = closed
    if sp.type == "NURBS":
        sp.order_u, sp.use_endpoint_u = 4, not closed
    cu.use_fill_caps = True
    tmp = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    bm = bmesh.new()
    bm.from_mesh(me)
    return finish(bm, name, mat, (0, 0, 0), 0, bake, 60)

def cushion(w, h, d, at, mat, r=0.06, bulge=0.03, rot=0, euler=None, welt=True, cuts=16, seed=0):
    """An upholstered cushion: rounded, filled out, a little creased, with piping."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    half = Vector((w / 2, d / 2, h / 2))
    r = min(r, h * 0.49)
    for v in bm.verts:
        q = v.co.copy()
        # more rows near the edges, where the curve is
        q = Vector([math.copysign(abs(c) ** 0.75, c) for c in q])
        p = Vector([q[i] * half[i] for i in range(3)])
        inner = Vector([max(-(half[i] - r), min(half[i] - r, p[i])) for i in range(3)])
        o = p - inner
        if o.length > 1e-6:
            o = o.normalized() * r
        c = inner + o
        fill = (1 - q.x ** 2) * (1 - q.y ** 2)
        c.z += math.copysign(bulge * fill, q.z) * (1 if abs(q.z) > 0.5 else abs(q.z))
        side = (1 - q.z ** 2)
        c.x += q.x ** 3 * bulge * 0.35 * side
        c.y += q.y ** 3 * bulge * 0.35 * side
        s = noise.noise(Vector((c.x * 7 + seed * 9, c.y * 7, c.z * 7)))
        t = noise.noise(Vector((c.x * 19 + seed * 5, c.y * 15, c.z * 9)))
        c += c.normalized() * (s * 0.006 + t * 0.0025)
        v.co = c
    ob = finish(bm, "cushion", mat, P(*at), rot, "vc", 180, euler=euler)
    if welt:
        for s in (1, -1):
            z = s * (h / 2 - r * 0.42)
            hw, hd = w / 2 - r * 0.1, d / 2 - r * 0.1
            pts = []
            k = r * 0.9
            for cx, cy, a0 in ((hw - k, hd - k, 0), (-hw + k, hd - k, 90), (-hw + k, -hd + k, 180), (hw - k, -hd + k, 270)):
                for a in range(0, 91, 30):
                    t = math.radians(a0 + a)
                    pts.append((cx + k * math.cos(t), z, -(cy + k * math.sin(t))))
            w_ob = tube(pts, 0.0045, mat, 8, closed=True, res=3)
            w_ob.matrix_world = Matrix.Translation(P(*at)) @ (Matrix.Rotation(rot, 4, "Z") if euler is None else euler_matrix(euler))
    return ob

def euler_matrix(e):
    from mathutils import Euler
    return Euler(e).to_matrix().to_4x4()

def scan(id, at, rot=0, scale=1, keep=None, skip=(), ratio=None, mat=None, bake="vc", euler=None, edit=None):
    """A scanned model placed in the room. `mat` re-covers it in one of ours."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{ASSETS}/{id}/{id}.gltf")
    new = [o for o in bpy.data.objects if o not in before]
    M = Matrix.Translation(P(*at)) @ (euler_matrix(euler) if euler else Matrix.Rotation(rot, 4, "Z")) @ Matrix.Scale(scale, 4)
    out = []
    for o in new:
        if o.type != "MESH" or (keep and not any(k in o.name for k in keep)) or any(k in o.name for k in skip):
            continue
        w = o.matrix_world.copy()
        o.animation_data_clear()
        o.parent = None
        if edit:
            w = edit(o, w)
        o.matrix_world = M @ w
        # one set of UVs, under one name, so rooms can be joined
        uvs = o.data.uv_layers
        while len(uvs) > 1:
            uvs.remove(uvs[-1])
        if uvs:
            uvs[0].name = "UVMap"
        want = ratio.get(o.name.split(".")[0], 1) if isinstance(ratio, dict) else (ratio or 1)
        if want < 1:
            d = o.modifiers.new("dec", "DECIMATE")
            d.ratio = want
        if mat:
            o.data.materials.clear()
            o.data.materials.append(material(mat))
        out.append(tag(o, bake))
    for o in new:
        if o not in out:
            bpy.data.objects.remove(o)
    return out

def drape(w, d, at, mat, onto, frames=70, res=0.016, thick=0.006, rot=0, pin=None, stiff=6, relax=1, slack=0.05, tuck=False):
    """Cloth dropped onto other objects and left to settle."""
    nx, ny = int(w / res), int(d / res)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=nx, y_segments=ny, size=0.5)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= d
        v.co.z += noise.noise(Vector((v.co.x * 4, v.co.y * 4, 3))) * 0.02
    ob = finish(bm, "cloth", mat, P(*at), rot, "vc", 180)
    ob.modifiers.clear()
    cl = ob.modifiers.new("cloth", "CLOTH")
    s = cl.settings
    s.quality, s.mass, s.tension_stiffness, s.compression_stiffness, s.bending_stiffness = 8, 0.4, 20, 20, stiff * 0.1
    s.air_damping = 2
    if tuck:  # held along its -x edge, as if pushed in behind the cushion
        g = ob.vertex_groups.new(name="pin")
        edge = min(v.co.x for v in ob.data.vertices)
        g.add([v.index for v in ob.data.vertices if v.co.x < edge + res * 2.5], 1, "REPLACE")
        s.vertex_group_mass = "pin"
    s.shrink_min = -slack  # a little too big for what it covers, so it folds
    cl.collision_settings.collision_quality = 4
    cl.collision_settings.distance_min = 0.006
    cl.collision_settings.use_self_collision = True
    cl.collision_settings.self_distance_min = 0.004
    cl.point_cache.frame_end = frames
    mods = []
    for o in onto:
        c = o.modifiers.new("hit", "COLLISION")
        o.collision.thickness_outer = 0.006
        o.collision.cloth_friction = 25
        mods.append((o, c))
    sc = bpy.context.scene
    for f in range(1, frames + 1):
        sc.frame_set(f)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    sc.frame_set(1)
    for o, c in mods:
        o.modifiers.remove(c)
    ob.modifiers.clear()
    ob.data = me
    for p in me.polygons:
        p.use_smooth = True
    sm = ob.modifiers.new("sm", "SMOOTH")
    sm.factor, sm.iterations = 0.5, relax
    so = ob.modifiers.new("so", "SOLIDIFY")
    so.thickness, so.offset = thick, 1
    return ob

def curtain(x0, x1, y0, y1, z, mat, folds=9, seed=0, depth=0.05):
    """Hung cloth: tight pleats at the rail that loosen toward the floor."""
    nx, ny = folds * 14, 26
    bm = bmesh.new()
    lay = bm.loops.layers.uv.new("UVMap")
    rr = random.Random(seed)
    ph = [rr.uniform(-0.5, 0.5) for _ in range(folds + 2)]
    am = [rr.uniform(0.7, 1.25) for _ in range(folds + 2)]
    grid = []
    for j in range(ny + 1):
        v = j / ny
        row = []
        for i in range(nx + 1):
            u = i / nx
            k = u * folds
            a = np.interp(k, range(folds + 2), am)
            p = np.interp(k, range(folds + 2), ph)
            open_ = 0.75 + 0.25 * (1 - v)
            w = math.sin(k * math.tau + p * (1 - v) * 1.6)
            off = depth * a * (0.62 + 0.38 * (1 - v)) * math.copysign(abs(w) ** 0.8, w)
            x = x0 + (x1 - x0) * u + math.cos(k * math.tau) * 0.012 * open_ + (u - 0.5) * 0.06 * (1 - v)
            row.append(bm.verts.new((x, -(z + off), y0 + (y1 - y0) * v)))
        grid.append(row)
    length = (x1 - x0) * 2.2
    for j in range(ny):
        for i in range(nx):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            t = MATS[mat]["tile"]
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[lay].uv = (a / nx * length / t, b / ny * (y1 - y0) / t)
    ob = finish(bm, "curtain", mat, (0, 0, 0), 0, "vc", 180, uv=False)
    ob.modifiers.clear()
    return ob

def rug(w, d, at, rot=0):
    """Woven, with a slightly uneven edge; the pattern runs once across it."""
    bm = bmesh.new()
    lay = bm.loops.layers.uv.new("UVMap")
    nx, ny, r = 60, 84, 0.012
    def pt(i, j):
        x, y = (i / nx - 0.5) * w, (j / ny - 0.5) * d
        e = noise.noise(Vector((x * 3, y * 3, 5))) * 0.006
        edge = min(i, nx - i, j, ny - j) == 0
        return bm.verts.new((x + (e if i in (0, nx) else 0), y + (e if j in (0, ny) else 0), 0.0 if edge else r + noise.noise(Vector((x * 5, y * 5, 1))) * 0.002))
    g = [[pt(i, j) for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx):
            f = bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[lay].uv = (a / nx, b / ny)
    ob = finish(bm, "rug", "rug", P(*at), rot, "lm", 180, uv=False)
    ob.modifiers.clear()

def ball(r, n=12):
    """Lathe points for a sphere."""
    return [(r * math.sin(i / n * math.pi), -r * math.cos(i / n * math.pi)) for i in range(n + 1)]

def frame(w, h, at, rot=0, mat="black", depth=0.032, face=0.022, matt=0.0, mat_mat="paper"):
    """A picture frame; the picture itself is hung by the site. rot 0 faces +z."""
    R = Matrix.Translation(P(*at)) @ Matrix.Rotation(rot, 4, "Z")
    def put(o):
        o.matrix_basis = R @ Matrix.LocRotScale(o.location, o.rotation_euler, None)
    for sx in (-1, 1):
        put(box(face, h + face * 2, depth, (sx * (w / 2 + face / 2), 0, 0), mat, 0.002, seg=1))
    for sy in (-1, 1):
        put(box(w, face, depth, (0, sy * (h / 2 + face / 2), 0), mat, 0.002, seg=1))
    put(box(w, h, 0.008, (0, 0, -depth / 2 + 0.006), mat_mat))

def light(kind, at, watts, color=(1, 0.78, 0.54), size=0.08, aim=None, size_y=None, spot=1.0, sky=False):
    """A lamp, or with `sky` daylight: the two are baked apart, see bake.py."""
    l = bpy.data.lights.new("l", kind)
    l.energy, l.color = watts, color
    if kind == "AREA":
        l.shape = "RECTANGLE" if size_y else "SQUARE"
        l.size = size
        if size_y:
            l.size_y = size_y
    else:
        l.shadow_soft_size = size
    if kind == "SPOT":
        l.spot_size, l.spot_blend = spot, 0.9
    o = bpy.data.objects.new("light", l)
    o["sky"] = sky
    o.location = P(*at)
    if aim:
        o.rotation_euler = (P(*aim) - o.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o
