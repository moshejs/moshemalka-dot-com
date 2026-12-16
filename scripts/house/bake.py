"""Bakes the light and writes what the site loads:
  public/house/<zone>.bin   gzipped, quantised geometry, grouped by material
  public/house/<zone>-light.webp   the light falling on walls, floors, furniture
Dense or curved things carry their light per vertex instead."""
import gzip, json, math, os, subprocess, time
import bpy
import numpy as np

SIZE = 4096
CEIL = {"down": 5.0, "up": 5.0}  # brightest light kept; the rest clips
ORIGIN, EXTENT = (-4.5, -0.5, -8.5), 17.0  # metres the positions are quantised over
CROPS = {}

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

def only(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob

def run():
    sc = bpy.context.scene
    sc.cycles.max_bounces, sc.cycles.diffuse_bounces = 8, 6
    sc.cycles.sample_clamp_indirect = 4
    b = sc.render.bake
    b.use_pass_direct = b.use_pass_indirect = True
    b.use_pass_color = False
    b.margin, b.margin_type = 10, "EXTEND"
    made = []
    for zone in ("down", "up"):
        for kind in ("lm", "vc"):
            obs = [o for o in bpy.data.objects if o.type == "MESH" and o.get("zone") == zone and o.get("bake") == kind]
            made.append((zone, kind, join(obs, f"{zone}-{kind}")))
    for zone, kind, ob in made:
        t = time.time()
        only(ob)
        me = ob.data
        if kind == "lm":
            uv = me.uv_layers.new(name="LM")
            me.uv_layers.active = uv
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="SELECT")
            bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
            bpy.ops.uv.select_all(action="SELECT")
            bpy.ops.uv.average_islands_scale()
            bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=5 / SIZE, shape_method="AABB")
            bpy.ops.object.mode_set(mode="OBJECT")
            img = bpy.data.images.new(f"{zone}-light", SIZE, SIZE, float_buffer=True)
            img.colorspace_settings.name = "Non-Color"
            for m in {s.material for s in ob.material_slots}:
                n = m.node_tree.nodes.new("ShaderNodeTexImage")
                n.image = img
                m.node_tree.nodes.active = n
            sc.cycles.samples = 768
            bpy.ops.object.bake(type="DIFFUSE", target="IMAGE_TEXTURES", save_mode="INTERNAL")
            px = np.empty(SIZE * SIZE * 4, np.float32)
            img.pixels.foreach_get(px)
            px = px.reshape(SIZE, SIZE, 4)[::-1, :, :3]
            used = px.max(2) > 0
            print("LIGHT", zone, "used %.2f" % used.mean(), "p50 %.3f p99 %.3f max %.2f" % tuple(np.percentile(px[used], [50, 99, 100])))
            # stored as a square root, which spends the 8 bits where dark rooms need them
            enc = np.sqrt(np.clip(px / CEIL[zone], 0, 1))
            (enc * 65535).astype("<u2").tofile(f".house-assets/{zone}-light.raw")
        else:
            at = me.color_attributes.new("light", "FLOAT_COLOR", "POINT")
            me.color_attributes.active_color = at
            sc.cycles.samples = 512
            bpy.ops.object.bake(type="DIFFUSE", target="VERTEX_COLORS")
        print("BAKE", zone, kind, "%.0fs" % (time.time() - t))
    for zone in ("down", "up"):
        export(zone, {k: o for z, k, o in made if z == zone})
    subprocess.check_call(["node", "scripts/house/light.mjs", str(SIZE)])

def export(zone, obs):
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
            c = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes["light"].data.foreach_get("color", c)
            c = np.sqrt((c.reshape(-1, 4)[:, :3] / CEIL[zone]).clip(0, 1))[lv]
            extra = np.round(c * 255).astype("u1")
        tri = tri.reshape(-1, 3)
        names = [s.material.name.split(".")[0] for s in ob.material_slots]
        for name in sorted(set(names)):
            pick = tri[np.isin(mats, [i for i, x in enumerate(names) if x == name])].ravel()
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
            g = {"mat": name, "kind": kind, "verts": w, "count": int(len(idx)), "uv": [*map(float, lo), *map(float, span)]}
            g["pos"], g["nor"], g["uv0"] = put(pos), put(nor), put(uniq[:, 6:8].astype("<u2"))
            if kind == "lm":
                g["light"] = put(uniq[:, 8:10].astype("<u2"))
            else:
                lc = np.zeros((w, 4), "u1"); lc[:, :3] = uniq[:, 8:11]
                g["light"] = put(lc)
            g["wide"] = w > 65535
            g["idx"] = put(idx.astype("<u4" if g["wide"] else "<u2"))
            groups.append(g)
    head = json.dumps({"origin": ORIGIN, "extent": EXTENT, "ceil": CEIL[zone], "groups": groups}, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    raw = len(head).to_bytes(4, "little") + head + bytes(blob)
    out = gzip.compress(raw, 9, mtime=0)
    open(f"public/house/{zone}.bin", "wb").write(out)
    print("EXPORT", zone, len(groups), "groups", sum(g["count"] for g in groups) // 3, "tris", "%.2f MB" % (len(out) / 1e6))
