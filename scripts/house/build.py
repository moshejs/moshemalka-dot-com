"""Builds the house and renders, or bakes and exports it.
  Blender -b --python scripts/house/build.py -- preview <out-prefix> [views…]
  Blender -b --python scripts/house/build.py -- bake [quick]
quick is rough and small, takes about two minutes and writes to
.house-assets/quick/; look at it with look.py.
Views are the names in lib/house.ts, each also as <name>-tall for a phone, or
six numbers: where from, where to.
ONLY=area[,area] builds the shells and just those areas, for a quick preview:
entry, kitchen, living, landing, den, bedroom. SAMPLES=32 renders rougher.
PHASE=night leaves only the lamps on, PHASE=day only the daylight."""
import os, sys, time, json, subprocess, math
sys.path.insert(0, os.getcwd() + "/scripts/house")
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import *
import rooms

args = sys.argv[sys.argv.index("--") + 1:]
t0 = time.time()
sc = bpy.context.scene
sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "METAL"
sc.cycles.device = "GPU"
only = [a.strip() for a in os.environ.get("ONLY", "").split(",") if a.strip()]
if set(only) - set(rooms.AREAS):
    sys.exit(f"ONLY takes {', '.join(rooms.AREAS)}")
if only and args[0] != "preview":
    sys.exit("ONLY is for previews: a bake needs the whole house")
rooms.build(only)
tris = {}
for o in bpy.data.objects:
    if o.type == "MESH":
        n = sum(len(p.vertices) - 2 for p in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)
        k = o["zone"] + " " + o.name.split(".")[0]
        tris[k] = tris.get(k, 0) + n
print("BUILT %.0fs" % (time.time() - t0), sum(tris.values()), "tris", sorted(tris.items(), key=lambda x: -x[1])[:14])

if args[0] == "preview":
    {"night": rooms.lamps_only, "day": rooms.sky_only, "dusk": lambda: None}[os.environ.get("PHASE", "dusk")]()
    views = json.loads(subprocess.check_output(["node", "scripts/house/views.mjs"]))
    sc.cycles.samples, sc.cycles.use_denoising = int(os.environ.get("SAMPLES", 96)), True
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.sensor_fit, cam.data.clip_start = "VERTICAL", 0.03
    for name in args[2:] or ["living", "kitchen", "entry", "den", "bedroom"]:
        # a view, or six numbers: where from, where to
        v = views.get(name) or dict(zip(("position", "lookAt"), [[float(n) for n in name.split(",")[i:i + 3]] for i in (0, 3)]), fov=50)
        sc.render.resolution_x, sc.render.resolution_y = (540, 1000) if name.endswith("-tall") else (1200, 750)
        cam.location = P(*v["position"])
        cam.rotation_euler = (P(*v["lookAt"]) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.angle_y = math.radians(v["fov"])
        sc.render.filepath = f"{args[1]}-{name.replace(',', '_')}.png"
        bpy.ops.render.render(write_still=True)
        print("SHOT", name, "%.0fs" % (time.time() - t0))
else:
    import bake
    bake.run(quick="quick" in args)
    print("BAKED %.0fs" % (time.time() - t0))
