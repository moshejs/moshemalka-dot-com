"""Shows a finished bake as the site would, without the site: loads the .bin and
the light maps, mixes the two layers and renders some views.
  Blender -b --python scripts/house/look.py -- <dir> <out-prefix> <lamps> <sky> [views…]
<dir> is public/house or .house-assets/quick; lamps and sky are levels, 1 0 for
night and 0.1 1 for day. CLAY=1 leaves the colours out, to judge the light;
SMALL=1 uses the maps a phone gets."""
import gzip, json, math, os, subprocess, sys
sys.path.insert(0, os.getcwd() + "/scripts/house")
import bpy
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import ASSETS, MATS, P, hexlin, image

src, prefix, lamps, sky = sys.argv[sys.argv.index("--") + 1:][:4]
names = sys.argv[sys.argv.index("--") + 5:] or ["living", "den", "bedroom"]
clay = bool(os.environ.get("CLAY"))
small = "-small" if os.environ.get("SMALL") else ""
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples, sc.cycles.max_bounces, sc.cycles.use_denoising = 16, 0, False
sc.view_settings.view_transform, sc.view_settings.look = "AgX", "AgX - Medium High Contrast"

def surface(name, kind, zone, head):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes.new, nt.links.new
    def vm(op, a, b):
        n = N("ShaderNodeVectorMath"); n.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = (v, v, v)
            elif isinstance(v, (list, tuple)): n.inputs[i].default_value = v
            else: L(v, n.inputs[i])
        return n.outputs[0]
    def tex(path, uv, data=False):
        t, u = N("ShaderNodeTexImage"), N("ShaderNodeUVMap")
        t.image, u.uv_map = image(path, data), uv
        L(u.outputs[0], t.inputs[0])
        return t.outputs[0]
    fell = []
    for file, attr, level, ceil in (("light", "light", lamps, "ceil"), ("sky", "sky", sky, "skyCeil")):
        if ceil not in head:
            continue
        if kind == "lm":
            c = tex(f"{os.getcwd()}/{src}/{zone}-{file}{small}.webp", "LM", True)
            c = vm("MULTIPLY", vm("MULTIPLY", vm("MULTIPLY", c, c), c), 2 * float(level))
        else:
            a = N("ShaderNodeVertexColor"); a.layer_name = attr
            c = vm("MULTIPLY", vm("MULTIPLY", a.outputs[0], a.outputs[0]), head[ceil] * float(level))
        fell.append(c)
    c = fell[0] if len(fell) == 1 else vm("ADD", *fell)
    d = MATS.get(name, {"color": "#ffffff", "diff": f"{name}-diff"})
    if d.get("emit"):
        c = vm("MULTIPLY", tuple(d["emit"]), 0.05 + float(lamps))
    elif not clay:
        c = vm("MULTIPLY", c, tuple(hexlin(d["color"])))
        diff = d.get("diff") or (d["set"] + "-diff" if d.get("map") else None)
        if diff and os.path.exists(f"{ASSETS}/tex/{diff}.jpg"):
            c = vm("MULTIPLY", c, tex(f"{ASSETS}/tex/{diff}.jpg", "UVMap"))
    e, o = N("ShaderNodeEmission"), N("ShaderNodeOutputMaterial")
    L(c, e.inputs[0]); L(e.outputs[0], o.inputs[0])
    return m

for zone in ("down", "up"):
    raw = gzip.decompress(open(f"{src}/{zone}.bin", "rb").read())
    n = int.from_bytes(raw[:4], "little")
    head, base = json.loads(raw[4:4 + n]), 4 + n
    print("LOOK", zone, "%.2f MB" % (os.path.getsize(f"{src}/{zone}.bin") / 1e6), sum(g["count"] for g in head["groups"]) // 3, "tris")
    for g in head["groups"]:
        v = g["verts"]
        get = lambda key, dt, k, count=None: np.frombuffer(raw, dt, (count or v) * k, base + g[key]).reshape(-1, k)
        co = get("pos", "<u2", 4)[:, :3] / 0xFFFF * head["extent"] + head["origin"]
        idx = get("idx", "<u4" if g["wide"] else "<u2", 3, g["count"] // 3).astype(np.int32)
        me = bpy.data.meshes.new(g["mat"])
        me.from_pydata((co[:, [0, 2, 1]] * (1, -1, 1)).tolist(), [], idx.tolist())
        flat = idx.ravel()
        def uv(name, a):
            me.uv_layers.new(name=name).data.foreach_set("uv", a[flat].astype(np.float32).ravel())
        uv("UVMap", get("uv0", "<u2", 2) / 0xFFFF * g["uv"][2:] + g["uv"][:2])
        if g["kind"] == "lm":
            uv("LM", get("light", "<u2", 2) / 0xFFFF)
        else:
            for key in ("light", "sky"):
                if key in g:
                    c = get(key, "u1", 4) / 255
                    c = np.concatenate([c[:, :3], np.ones((v, 1))], 1).astype(np.float32)
                    me.color_attributes.new(key, "FLOAT_COLOR", "POINT").data.foreach_set("color", c.ravel())
        me.materials.append(surface(g["mat"], g["kind"], zone, head))
        ob = bpy.data.objects.new(zone, me)
        sc.collection.objects.link(ob)

views = json.loads(subprocess.check_output(["node", "scripts/house/views.mjs"]))
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.sensor_fit, cam.data.clip_start = "VERTICAL", 0.03
for name in names:
    # a view, or six numbers: where from, where to
    v = views.get(name) or dict(zip(("position", "lookAt"), np.array(name.split(","), float).reshape(2, 3).tolist()), fov=60)
    sc.render.resolution_x, sc.render.resolution_y = (540, 1000) if name.endswith("-tall") else (1200, 750)
    cam.location = P(*v["position"])
    cam.rotation_euler = (P(*v["lookAt"]) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.angle_y = math.radians(v["fov"])
    sc.render.filepath = f"{prefix}-{name.replace(',', '_')}.png"
    bpy.ops.render.render(write_still=True)
