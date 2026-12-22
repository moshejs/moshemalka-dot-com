"""Renders the view from the balconies: an invented skyline, by day and by
night, the same to the pixel so the site can fade one into the other
(city-day.webp, city-night.webp). Neither has a sunset in it: the day's horizon
is pale and even, for the site to colour at dawn and dusk. SAMPLES=32 is a rough look."""
import bpy, math, os, random, subprocess
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "METAL"; p.get_devices()
for d in p.devices: d.use = d.type == "METAL"
sc.cycles.device = "GPU"; sc.cycles.samples = int(os.environ.get("SAMPLES", 256)); sc.cycles.use_denoising = True
r = random.Random(12)
def mat(tint, lit, warm):
    m = bpy.data.materials.new("b"); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes.new; L = nt.links.new
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 0.55
    geo = N("ShaderNodeNewGeometry"); sep = N("ShaderNodeSeparateXYZ"); L(geo.outputs["Position"], sep.inputs[0])
    nsep = N("ShaderNodeSeparateXYZ"); L(geo.outputs["Normal"], nsep.inputs[0])
    def math_(op, a, b=None):
        n = N("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L(v, n.inputs[i])
        return n.outputs[0]
    across = math_("ADD", sep.outputs[0], sep.outputs[1])
    cw, ch = r.uniform(2.6, 4), r.uniform(3.1, 3.8)
    cx, cz = math_("DIVIDE", across, cw), math_("DIVIDE", sep.outputs[2], ch)
    fx, fz = math_("FRACT", cx), math_("FRACT", cz)
    inside = math_("MULTIPLY", math_("MULTIPLY", math_("GREATER_THAN", fx, .28), math_("LESS_THAN", fx, .74)), math_("MULTIPLY", math_("GREATER_THAN", fz, .3), math_("LESS_THAN", fz, .8)))
    wall = math_("LESS_THAN", math_("ABSOLUTE", nsep.outputs[2]), .5)
    comb = N("ShaderNodeCombineXYZ"); L(math_("FLOOR", cx), comb.inputs[0]); L(math_("FLOOR", cz), comb.inputs[1]); comb.inputs[2].default_value = r.random() * 99
    wn = N("ShaderNodeTexWhiteNoise"); wn.noise_dimensions = "3D"; L(comb.outputs[0], wn.inputs["Vector"])
    on = math_("LESS_THAN", wn.outputs["Value"], lit)
    csep = N("ShaderNodeSeparateColor"); L(wn.outputs["Color"], csep.inputs[0])
    power = math_("MULTIPLY", math_("MULTIPLY", math_("MULTIPLY", inside, wall), on), math_("ADD", math_("MULTIPLY", csep.outputs[1], 2.4), .5))
    ramp = N("ShaderNodeValToRGB"); L(csep.outputs[2], ramp.inputs[0])
    ramp.color_ramp.elements[0].color = (1, .5, .2, 1); ramp.color_ramp.elements[1].color = (1, .82, .6, 1)
    L(ramp.outputs[0], bsdf.inputs["Emission Color"]); 
    lights = N("ShaderNodeValue"); lights.name = "lights"; lights.outputs[0].default_value = 1
    L(math_("MULTIPLY", power, lights.outputs[0]), bsdf.inputs["Emission Strength"])
    mix = N("ShaderNodeMix"); mix.data_type = "RGBA"; L(math_("MULTIPLY", inside, wall), mix.inputs["Factor"])
    cols = [i for i in mix.inputs if i.type == "RGBA"]; cols[0].default_value = (*tint, 1)
    # dark glass, or a blind half the way to the wall's colour
    blind = N("ShaderNodeValToRGB"); blind.color_ramp.interpolation = "CONSTANT"; L(csep.outputs[0], blind.inputs[0])
    blind.color_ramp.elements[0].color = (.02, .025, .04, 1)
    blind.color_ramp.elements[1].position, blind.color_ramp.elements[1].color = .72, (*[.05 + t * .6 for t in tint], 1)
    L(blind.outputs[0], cols[1])
    # a course of stone at every floor
    band = N("ShaderNodeMix"); band.data_type = "RGBA"; L(math_("MULTIPLY", wall, math_("LESS_THAN", fz, .09)), band.inputs["Factor"])
    bc = [i for i in band.inputs if i.type == "RGBA"]; bc[0].default_value = (*tint, 1); bc[1].default_value = (*[min(1, t * 1.5 + .03) for t in tint], 1)
    L([o for o in band.outputs if o.type == "RGBA"][0], cols[0])
    L([o for o in mix.outputs if o.type == "RGBA"][0], bsdf.inputs["Base Color"])
    return m
tints = [(.28, .13, .09), (.34, .27, .2), (.2, .18, .19), (.4, .34, .28), (.15, .11, .1), (.24, .2, .24)]
mats = [mat(t, r.uniform(.22, .42), 1) for t in tints for _ in range(2)]
def cube(x, y, w, d, h, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, h / 2)); o = bpy.context.object; o.scale = (w, d, h); o.data.materials.append(m); return o
dark = bpy.data.materials.new("dark"); dark.use_nodes = True
next(n for n in dark.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = (.06, .05, .05, 1)
for row in range(15):
    y = 70 + row * 46
    x = -420 - row * 22
    while x < 420 + row * 22:
        w, d = r.uniform(16, 34), r.uniform(18, 34)
        h = r.uniform(14, 30) + (r.uniform(0, 34) if row > 3 else 0) + (r.uniform(20, 110) if row > 7 and r.random() < .32 else 0)
        m = r.choice(mats); cube(x + w / 2, y, w, d, h, m)
        cube(x + w / 2, y, w + .8, d + .8, .9, dark).location.z = h + .3
        if r.random() < .5: cube(x + w * r.uniform(.3, .7), y, 5, 5, 4, dark).location.z = h + 2
        if h < 50 and r.random() < .35:  # water tower
            bpy.ops.mesh.primitive_cylinder_add(radius=2, depth=4, location=(x + w * .6, y - 3, h + 6)); bpy.context.object.data.materials.append(dark)
            bpy.ops.mesh.primitive_cone_add(radius1=2.2, depth=1.6, location=(x + w * .6, y - 3, h + 8.8)); bpy.context.object.data.materials.append(dark)
            for q in (-1.3, 1.3): cube(x + w * .6 + q, y - 3, .3, .3, 4, dark).location.z = h + 2
        if h > 110: cube(x + w / 2, y, 1, 1, h * .18, dark).location.z = h * 1.09
        x += w + r.choice((.5, .5, 3, 11))
bpy.ops.mesh.primitive_plane_add(size=4000); bpy.context.object.data.materials.append(dark)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree
bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); rm = nt.nodes.new("ShaderNodeValToRGB")
nt.links.new(tc.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs[2], rm.inputs[0]); nt.links.new(rm.outputs[0], bg.inputs["Color"])
vol = bpy.data.materials.new("haze"); vol.use_nodes = True; vn = vol.node_tree; vn.nodes.clear()
o = vn.nodes.new("ShaderNodeOutputMaterial"); v = vn.nodes.new("ShaderNodeVolumePrincipled"); v.inputs["Density"].default_value = .0011; v.inputs["Color"].default_value = (.9, .6, .6, 1)
vn.links.new(v.outputs[0], o.inputs["Volume"]); c = cube(0, 420, 1600, 820, 160, vol)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, 0, 34); cam.rotation_euler = (math.radians(90), 0, 0); cam.data.angle = math.radians(84); cam.data.shift_y = .17; cam.data.clip_end = 5000
sc.render.resolution_x, sc.render.resolution_y = 2400, 1600
sc.view_settings.view_transform = "Standard"
sun = bpy.data.lights.new("sun", "SUN"); sun.angle = .15
so = bpy.data.objects.new("sun", sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(48), 0, math.radians(-38))

# the sky from the horizon up, how bright it is, the sun, the haze's colour and
# thickness, windows lit
TIMES = {
    "day": ([(0, (.9, .92, .94)), (.08, (.76, .85, .94)), (.25, (.46, .66, .9)), (.62, (.2, .42, .78))], 1, 3.4, (.92, .95, 1), .0006, 0),
    "night": ([(0, (.105, .085, .12)), (.08, (.062, .056, .1)), (.25, (.022, .026, .062)), (.62, (.007, .01, .03))], 1, 0, (.7, .72, .9), .0011, 1),
}
out = os.getcwd() + "/.house-assets"
for time, (sky, strength, sunny, haze, thick, on) in TIMES.items():
    e = rm.color_ramp.elements
    while len(e) > 1: e.remove(e[-1])
    e[0].position, e[0].color = sky[0][0], (*sky[0][1], 1)
    for pos, c in sky[1:]: e.new(pos).color = (*c, 1)
    bg.inputs["Strength"].default_value, sun.energy = strength, sunny
    v.inputs["Color"].default_value = (*haze, 1); v.inputs["Density"].default_value = thick
    for m in mats: m.node_tree.nodes["lights"].outputs[0].default_value = on
    sc.render.filepath = f"{out}/city-{time}.png"; bpy.ops.render.render(write_still=True)
    subprocess.check_call(["node", "-e", "require('sharp')(process.argv[1]).webp({ quality: 74, effort: 6 }).toFile(process.argv[2])",
                           sc.render.filepath, os.environ.get("OUT", "public/house") + f"/city-{time}.webp"])
