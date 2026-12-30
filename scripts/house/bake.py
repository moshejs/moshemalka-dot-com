"""Bakes the light and writes what the site loads. There are two layers, baked
apart so the site can mix them by the time of day (docs/HOUSE-PLAN.md):
  lamps  everything artificial, at evening strength
  sky    white daylight through the doors and the window, every lamp off
Files, <zone> being down or up:
  public/house/<zone>.bin          gzipped, quantised geometry, by material
  public/house/<zone>-light.webp   lamps, on walls, floors and furniture
  public/house/<zone>-sky.webp     sky, on the same UVs
Dense or curved things carry both layers per vertex in the .bin instead.
A quick bake is the same thing, rough, into .house-assets/quick/."""
import gzip, json, math, os, random, subprocess, time
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import rooms
from common import BACK, BACK2, F, FRONT, MATS, X
from kit import PARTS

CEIL = 2.0  # brightest light kept, in every file; CEIL in light.mjs
KNEE = 1.2  # above this it is eased towards CEIL, so that a wall by a lamp keeps its shape and colour
DIM = 0.04  # the most light a gap too narrow for the map is given; see mend()
SOFT = {"bed-navy", "bed-charcoal", "bed-quilt", "kitchen-seat"}  # see heal()
ORIGIN, EXTENT = (-4.5, -0.5, -8.5), 17.0  # metres the positions are quantised over
# atlas px for lamps and sky, samples per texel and per vertex, px between islands
FULL = dict(size=4096, sky=2048, texel=768, vertex=512, gap=8, out="public/house", raw=".house-assets")
QUICK = dict(size=1024, sky=1024, texel=48, vertex=48, gap=2, out=".house-assets/quick", raw=".house-assets/quick")

def join(obs, name):
    bpy.ops.object.select_all(action="DESELECT")
    dg = bpy.context.evaluated_depsgraph_get()
    flat = []
    for o in obs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        for a in [a.name for a in me.color_attributes]:
            me.color_attributes.remove(me.color_attributes[a])
        if not me.uv_layers:
            me.uv_layers.new(name="UVMap")
        # which part each face is of, for cull() and export()
        me.attributes.new("part", "INT", "FACE").data.foreach_set("value", np.full(len(me.polygons), o.get("part", 0), np.int32))
        n = bpy.data.objects.new(name, me)
        n.matrix_world = o.matrix_world.copy()
        bpy.context.scene.collection.objects.link(n)
        flat.append(n)
    for o in obs:
        bpy.data.objects.remove(o)
    for n in flat:
        n.select_set(True)
    bpy.context.view_layer.objects.active = flat[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return ob

def parts(me):
    """The number in PARTS of each face."""
    of = np.zeros(len(me.polygons), np.int32)
    me.attributes["part"].data.foreach_get("value", of)
    return of

def only(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob

def cull(ob):
    """Takes off the faces nobody can see: the outsides of walls, the backs of
    skins. They filled nearly half the atlas. They stay in the scene, as an
    object that is not exported, so the light is the same."""
    dg = bpy.context.evaluated_depsgraph_get()
    verts, polys = [], []
    for o in bpy.data.objects:
        if o.type == "MESH":
            n, M = len(verts), o.matrix_world
            verts += [M @ v.co for v in o.data.vertices]
            polys += [[n + i for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(verts, polys)
    r = random.Random(3)
    up = ob.name.startswith("up")
    y0, front = (F, BACK2) if up else (0, FRONT)
    # eyes all over the floor, on the balcony, and up and down the stairs
    eyes = [(r.uniform(-X + 0.05, X - 0.05), y0 + r.uniform(0.15, 2.4), r.uniform(BACK + 0.05, front - 0.05)) for _ in range(900)]
    eyes += [(r.uniform(-X, 0.6), y0 + r.uniform(0.15, 2.4), r.uniform(BACK - 1.4, BACK - 0.2)) for _ in range(120)]
    eyes += [(r.uniform(1.55, 2.3), r.uniform(1.2, 5.2), r.uniform(-0.6, 3.3)) for _ in range(250)]
    eyes = [Vector((x, -z, y)) for x, y, z in eyes]
    # but not inside a cupboard or the hollow behind a wall: only where the
    # cameras can get to, one clear line after another
    cams = json.loads(subprocess.check_output(["node", "scripts/house/views.mjs"]))
    near = [Vector((x, -z, y)) for x, y, z in (v["position"] for v in cams.values())]
    left, eyes = eyes, []
    while near:
        e = near.pop()
        eyes.append(e)
        clear = [tree.ray_cast(e, (o - e).normalized(), (o - e).length)[0] is None for o in left]
        near += [o for o, c in zip(left, clear) if c]
        left = [o for o, c in zip(left, clear) if not c]
    r.shuffle(eyes)
    me = ob.data
    gone = []
    of = parts(me)
    for p in me.polygons:
        if p.area < 0.02 or of[p.index]:  # what opens will be seen
            continue
        c = [me.vertices[i].co for i in p.vertices]
        n = p.normal
        def seen():
            for e in eyes:
                if (e - p.center).dot(n) <= 0.002:
                    continue
                w = [r.random() ** 2 for _ in c]  # squared, so that corners are tried too
                at = sum((v * k for v, k in zip(c, w)), Vector()) / sum(w)
                d = at - e
                hit = tree.ray_cast(e, d.normalized(), d.length - 0.0015)
                if hit[0] is None:
                    return True
            return False
        if not seen():
            gone.append(p.index)
    if not gone:
        return
    area = sum(me.polygons[i].area for i in gone)
    print("CULL", ob.name, len(gone), "faces", "%.0f of %.0f m2" % (area, sum(p.area for p in me.polygons)))
    only(ob)
    for p in me.polygons:
        p.select = False
    for i in gone:
        me.polygons[i].select = True
    bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.separate(type="SELECTED")
    bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.context.selected_objects:
        if o is not ob:
            o.name = "unseen"
    only(ob)

def unwrap(ob, size, gap):
    only(ob)
    ob.data.uv_layers.active = ob.data.uv_layers.new(name="LM")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=gap / size, shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")

def fill(px, ok):
    """Paints the texels that hold no light from the nearest that do, coarser
    and coarser, so that nothing dark bleeds into an edge when the map is
    filtered or shrunk."""
    if len(ok) == 1:
        return px
    half = len(ok) // 2
    w = ok.reshape(half, 2, half, 2).astype(np.float32)
    n = w.sum((1, 3))
    small = (px.reshape(half, 2, half, 2, 3) * w[..., None]).sum((1, 3)) / np.maximum(n, 1)[..., None]
    small = fill(small, n > 0)
    big = small.repeat(2, 0).repeat(2, 1)
    big[ok] = px[ok]
    return big

def ease(px):
    top = px.max(-1, keepdims=True)
    room = CEIL - KNEE
    soft = np.where(top > KNEE, CEIL - room * np.exp(-(top - KNEE) / room), top)
    return px * (soft / np.maximum(top, 1e-6))

def lit(lamps, sky):
    """Which points are not buried in something: some light gets to them."""
    return (lamps.max(-1) > 0.0015) | (sky.max(-1) > 0.02)

def slim(uv, size):
    """The texels that light a face too narrow to have any of its own."""
    m = np.zeros((size, size), bool)
    e = uv - np.roll(uv, 1, 1)
    long = np.sqrt((e ** 2).sum(-1)).max(1)
    high = np.abs(e[:, 0, 0] * e[:, 1, 1] - e[:, 0, 1] * e[:, 1, 0]) / np.maximum(long, 1e-9)
    for tri in uv[(high * size < 1.5) & (long * size > 4)]:
        n = int(np.ptp(tri, 0).max() * size * 2) + 2
        a = np.linspace(0, 1, n)[:, None]
        for p, q in ((0, 1), (1, 2), (2, 0)):
            at = np.floor((tri[p] + a * (tri[q] - tri[p])) * (size, -size) + (-0.5, size - 0.5)).astype(int)
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
                m[(at[:, 1] + dy).clip(0, size - 1), (at[:, 0] + dx).clip(0, size - 1)] = True
    return m

def lm_faces(ob):
    """Where each triangle lies on the light map."""
    me = ob.data
    me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", tri)
    l = np.empty(len(me.loops) * 2, np.float32); me.uv_layers["LM"].data.foreach_get("uv", l)
    return l.reshape(-1, 2)[tri].reshape(-1, 3, 2)

def spread(px, known, where, reach):
    """Carries the light of the `known` texels on over `where`, one texel at a
    time and never across a gap. Returns it, and how far it got."""
    out, known = px.copy(), known.copy()
    sides = lambda m: m[:-2, 1:-1] + m[2:, 1:-1] + m[1:-1, :-2] + m[1:-1, 2:]
    for _ in range(reach):
        k = np.pad(known, 1).astype(np.float32)
        v = np.pad(out, ((1, 1), (1, 1), (0, 0))) * k[..., None]
        n = sides(k)
        new = where & ~known & (n > 0)
        out[new] = sides(v)[new] / n[new][:, None]
        known[new] = True
    return out, known

def mend(px, used, ok, half, thin, reach):
    """Light for every texel. Those buried close to a lit one, `reach` texels at
    most, go on from it along their own surface; a face buried whole stays dark, which is what
    draws the gaps round doors and between boards. The `half` lit are
    redone from the wholly lit. A `thin` face may share the texels of a buried one, and
    would come out black: it gets a little of the light about, never more than
    DIM, or the gaps would shine. Between islands each runs on a few texels."""
    out = spread(px, ok, used, reach)[0]
    along, got = spread(px, ok & ~half, used, reach // 2)
    out[half & got] = along[half & got]
    missed = thin & used & (px.max(-1) < 0.01)
    b = reach * 16
    w = (thin & used & ~missed).reshape(len(out) // b, b, len(out) // b, b)
    n = w.sum((1, 3))
    mean = (out.reshape(*w.shape, 3) * w[..., None]).sum((1, 3)) / np.maximum(n, 1)[..., None]
    about = fill(mean, n > 0).repeat(b, 0).repeat(b, 1)
    out[missed] = np.maximum(out, np.minimum(0.4 * about, DIM))[missed]
    out[~used] = fill(*spread(out, used, ~used, max(3, reach // 3)))[~used]
    return out

def beside(m):
    """Those texels and the ones touching them."""
    p = np.pad(m, 1)
    return p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]

def bake_map(ob, name, size, samples):
    """The light on every texel, top row first, and which texels are in use."""
    img = bpy.data.images.new(name, size, size, alpha=True, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    img.generated_color = (0, 0, 0, 0)
    for m in {s.material for s in ob.material_slots}:
        nodes = m.node_tree.nodes
        n = nodes.get("bake") or nodes.new("ShaderNodeTexImage")
        n.name, n.image = "bake", img
        nodes.active = n
    only(ob)
    bpy.context.scene.cycles.samples = samples
    bpy.ops.object.bake(type="DIFFUSE", target="IMAGE_TEXTURES", save_mode="INTERNAL")
    px = np.empty(size * size * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    px = px.reshape(size, size, 4)[::-1]
    return px[..., :3].copy(), px[..., 3] > 0

def both_sided(ob, name):
    """Takes the cloth and leaves drawn from both sides into an object of their own."""
    slots = {i for i, s in enumerate(ob.material_slots) if MATS.get(s.material.name.split(".")[0], {}).get("double")}
    pick = [p.material_index in slots for p in ob.data.polygons]
    if not any(pick):
        return None
    only(ob)
    ob.data.polygons.foreach_set("select", pick)
    bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.separate(type="SELECTED")
    bpy.ops.object.mode_set(mode="OBJECT")
    new = next(o for o in bpy.context.selected_objects if o is not ob)
    new.name = name
    return new

def bake_brighter(ob, name, samples):
    """Light on a thin thing from whichever side has more of it: its normals may
    face either way, and light comes through cloth and leaves."""
    bake_verts(ob, name, samples)
    ob.data.flip_normals()
    bake_verts(ob, name + "-back", samples)
    ob.data.flip_normals()
    at = ob.data.color_attributes
    best = np.ones((len(ob.data.vertices), 4), np.float32)
    best[:, :3] = np.maximum(verts(ob.data, name), verts(ob.data, name + "-back"))
    at[name].data.foreach_set("color", best.ravel())
    at.remove(at[name + "-back"])

def bake_verts(ob, name, samples):
    me = ob.data
    at = me.color_attributes.new(name, "FLOAT_COLOR", "POINT")
    me.color_attributes.active_color = at
    only(ob)
    bpy.context.scene.cycles.samples = samples
    bpy.ops.object.bake(type="DIFFUSE", target="VERTEX_COLORS")

def verts(me, name):
    c = np.empty(len(me.vertices) * 4, np.float32)
    me.color_attributes[name].data.foreach_get("color", c)
    return c.reshape(-1, 4)[:, :3].copy()

def heal(me):
    """A point pushed into something else is baked black and drags a dark
    smear across its triangles; it takes the light of the points round it."""
    e = np.empty(len(me.edges) * 2, np.int32)
    me.edges.foreach_get("vertices", e)
    a, b = np.concatenate([e[::2], e[1::2]]), np.concatenate([e[1::2], e[::2]])
    ls = [verts(me, "lamps"), verts(me, "sky")]
    ok = lit(*ls)
    print("HEAL", me.name, "%.1f%% dark" % (100 * (1 - ok.mean())))
    for _ in range(6):
        n = np.bincount(a, ok[b], len(ok))
        new = ~ok & (n > 0)
        for l in ls:
            for k in range(3):
                s = np.bincount(a, l[b, k] * ok[b], len(ok))
                l[new, k] = s[new] / n[new]
        ok |= new
    # Soft things have many small faces, and the chance in each point's light shows
    # on them as blotches. Light on cloth changes slowly: even it out.
    soft = np.zeros(len(ok), bool)
    slots = [s.name.split(".")[0] in SOFT for s in me.materials]
    for p in me.polygons:
        if slots[p.material_index]:
            soft[list(p.vertices)] = True
    n = np.maximum(np.bincount(a, minlength=len(ok)), 1)
    for l in ls if soft.any() else ():
        for _ in range(6):
            l[soft] = ((l + np.stack([np.bincount(a, l[b, k], len(ok)) / n for k in range(3)], 1)) / 2)[soft]
    return ls

def keep_maps(maps, faces, q):
    """Mends both layers of each floor and stores them for light.mjs."""
    k = q["size"] // q["sky"]
    for zone in ("down", "up"):
        (lamps, used), (sky, used2) = maps[zone, "lamps"], maps[zone, "sky"]
        # a texel half under something is half dark, and would draw a line there
        fine = lambda m: m.reshape(len(sky), k, len(sky), k)
        light_ = lit(lamps, sky.repeat(k, 0).repeat(k, 1))
        ok = used & ~beside(used & ~light_)
        ok2 = used2 & fine(ok).any((1, 3))
        # The sky's texels are the bigger, and may be half under what the lamps'
        # are clear of: that is the dark slit along a ceiling.
        dark = used2 & ~lit(0 * sky, sky) & ~fine(light_ & used).any((1, 3))
        half = ok2 & (fine(used & ~ok).any((1, 3)) | beside(dark))
        for name, px, all_, good, part in (("light", lamps, used, ok, used & False), ("sky", sky, used2, ok2, half)):
            print("LIGHT", zone, name, "covers %.2f, lit %.2f" % (used.mean(), good.mean()), "p50 %.3f p99 %.3f max %.2f" % tuple(np.percentile(px[good], [50, 99, 100])))
            # stored as a square root, which spends the bits where dark rooms need them
            enc = np.sqrt(mend(ease(px), all_, good, part, slim(faces[zone], len(px)), max(3, len(px) // 256)) / CEIL).clip(0, 1)
            (enc * 65535).astype("<u2").tofile(f"{q['raw']}/{zone}-{name}.raw")

def run(quick=False):
    q = QUICK if quick else FULL
    for d in (q["out"], q["raw"]):
        os.makedirs(d, exist_ok=True)
    sc = bpy.context.scene
    sc.cycles.max_bounces, sc.cycles.diffuse_bounces = 8, 6
    sc.cycles.sample_clamp_indirect = 4
    b = sc.render.bake
    b.use_pass_direct = b.use_pass_indirect = True
    b.use_pass_color = False
    b.margin = 0  # fill() does it
    made = {}
    for zone in ("down", "up"):
        for kind in ("lm", "vc"):
            obs = [o for o in bpy.data.objects if o.type == "MESH" and o.get("zone") == zone and o.get("bake") == kind]
            made[zone, kind] = join(obs, f"{zone}-{kind}")
        thin = both_sided(made[zone, "vc"], f"{zone}-thin")
        if thin:
            made[zone, "thin"] = thin
    t = time.time()
    for zone in ("down", "up"):
        cull(made[zone, "lm"])
    for zone in ("down", "up"):
        unwrap(made[zone, "lm"], q["size"], q["gap"])
    print("UNWRAPPED %.0fs" % (time.time() - t))
    maps = {}
    for layer, only_, size in (("lamps", rooms.lamps_only, q["size"]), ("sky", rooms.sky_only, q["sky"])):
        only_()
        for (zone, kind), ob in made.items():
            t = time.time()
            if kind == "vc":
                bake_verts(ob, layer, q["vertex"])
            elif kind == "thin":
                bake_brighter(ob, layer, q["vertex"])
            else:
                maps[zone, layer] = bake_map(ob, f"{zone}-{layer}", size, q["texel"])
            print("BAKE", zone, kind, layer, "%.0fs" % (time.time() - t))
    keep_maps(maps, {zone: lm_faces(made[zone, "lm"]) for zone in ("down", "up")}, q)
    for zone in ("down", "up"):
        export(zone, {k: o for (z, k), o in made.items() if z == zone}, q["out"])
    subprocess.check_call(["node", "scripts/house/light.mjs", q["raw"], q["out"], str(q["size"]), str(q["sky"])])

def export(zone, obs, out_dir):
    blob, groups = bytearray(), []
    def put(a):
        while len(blob) % 4:
            blob.append(0)
        at = len(blob)
        blob.extend(a.tobytes())
        return at
    for kind, ob in obs.items():
        me = ob.data
        me.calc_loop_triangles()
        nl, nt = len(me.loops), len(me.loop_triangles)
        tri = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("loops", tri)
        mats = np.empty(nt, np.int32); me.loop_triangles.foreach_get("material_index", mats)
        face = np.empty(nt, np.int32); me.loop_triangles.foreach_get("polygon_index", face)
        of = parts(me)[face]
        of[of == PARTS.index("inside")] = 0  # it stays where it is
        lv = np.empty(nl, np.int32); me.loops.foreach_get("vertex_index", lv)
        co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)[lv]
        no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3)
        # Blender's z-up back to the site's y-up
        co, no = co[:, [0, 2, 1]] * (1, 1, -1), no[:, [0, 2, 1]] * (1, 1, -1)
        uv = np.empty(nl * 2, np.float32); me.uv_layers["UVMap"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
        q = np.round((co - ORIGIN) / EXTENT * 65535).clip(0, 65535).astype("<u2")
        n8 = np.round(no * 127).clip(-127, 127).astype("i1")
        if kind == "lm":
            l = np.empty(nl * 2, np.float32); me.uv_layers["LM"].data.foreach_get("uv", l)
            extra = np.round(l.reshape(-1, 2).clip(0, 1) * 65535).astype("<u2")
        else:
            c = [np.sqrt((ease(l) / CEIL).clip(0, 1))[lv] for l in heal(me)]
            extra = np.round(np.concatenate(c, 1) * 255).astype("u1")
        tri = tri.reshape(-1, 3)
        names = [s.material.name.split(".")[0] for s in ob.material_slots]
        for name, moves in ((n, m) for n in sorted(set(names)) for m in sorted(set(of.tolist()))):
            pick = tri[np.isin(mats, [i for i, x in enumerate(names) if x == name]) & (of == moves)].ravel()
            if not len(pick):
                continue
            u = uv[pick]
            lo, hi = u.min(0), u.max(0)
            span = np.maximum(hi - lo, 1e-6)
            u16 = np.round((u - lo) / span * 65535).astype("<u2")
            rec = np.concatenate([q[pick].astype(np.int32), n8[pick].astype(np.int32), u16.astype(np.int32), extra[pick].astype(np.int32)], 1)
            uniq, idx = np.unique(rec, axis=0, return_inverse=True)
            idx = idx.ravel()
            # renumber in drawing order, which is kinder to the GPU and to gzip
            first = np.full(len(uniq), -1); order = []
            _, fi = np.unique(idx, return_index=True)
            order = idx[np.sort(fi)]
            first[order] = np.arange(len(order))
            idx, uniq = first[idx], uniq[order]
            w = uniq.shape[0]
            pos = np.zeros((w, 4), "<u2"); pos[:, :3] = uniq[:, :3]
            nor = np.zeros((w, 4), "i1"); nor[:, :3] = uniq[:, 3:6]
            g = {"mat": name, "kind": "lm" if kind == "lm" else "vc", "verts": w, "count": int(len(idx)), "uv": [*map(float, lo), *map(float, span)]}
            if moves:
                g["part"] = PARTS[moves]
            g["pos"], g["nor"], g["uv0"] = put(pos), put(nor), put(uniq[:, 6:8].astype("<u2"))
            if kind == "lm":
                g["light"] = put(uniq[:, 8:10].astype("<u2"))
            else:
                for key, i in (("light", 8), ("sky", 11)):
                    lc = np.zeros((w, 4), "u1"); lc[:, :3] = uniq[:, i:i + 3]
                    g[key] = put(lc)
            g["wide"] = w > 65535
            g["idx"] = put(idx.astype("<u4" if g["wide"] else "<u2"))
            groups.append(g)
    head = json.dumps({"origin": ORIGIN, "extent": EXTENT, "ceil": CEIL, "skyCeil": CEIL, "groups": groups}, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    raw = len(head).to_bytes(4, "little") + head + bytes(blob)
    out = gzip.compress(raw, 9, mtime=0)
    open(f"{out_dir}/{zone}.bin", "wb").write(out)
    print("EXPORT", zone, len(groups), "groups", sum(g["count"] for g in groups) // 3, "tris", "%.2f MB" % (len(out) / 1e6))
