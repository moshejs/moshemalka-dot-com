"""Renders the view from the balconies: an invented skyline at dusk."""
import bpy, math, os, random
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "METAL"; p.get_devices()
for d in p.devices: d.use = d.type == "METAL"
sc.cycles.device = "GPU"; sc.cycles.samples = 256; sc.cycles.use_denoising = True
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
    L(ramp.outputs[0], bsdf.inputs["Emission Color"]); L(power, bsdf.inputs["Emission Strength"])
    mix = N("ShaderNodeMix"); mix.data_type = "RGBA"; L(math_("MULTIPLY", inside, wall), mix.inputs["Factor"])
    cols = [i for i in mix.inputs if i.type == "RGBA"]; cols[0].default_value = (*tint, 1); cols[1].default_value = (.02, .025, .04, 1)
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
e = rm.color_ramp.elements; e[0].position, e[0].color = 0, (1.0, .34, .13, 1); e[1].position, e[1].color = .62, (.018, .028, .095, 1)
for pos, c in ((.07, (.85, .27, .17, 1)), (.16, (.42, .17, .24, 1)), (.3, (.12, .09, .23, 1))): e.new(pos).color = c
bg.inputs["Strength"].default_value = .8
vol = bpy.data.materials.new("haze"); vol.use_nodes = True; vn = vol.node_tree; vn.nodes.clear()
o = vn.nodes.new("ShaderNodeOutputMaterial"); v = vn.nodes.new("ShaderNodeVolumePrincipled"); v.inputs["Density"].default_value = .0011; v.inputs["Color"].default_value = (.9, .6, .6, 1)
vn.links.new(v.outputs[0], o.inputs["Volume"]); c = cube(0, 420, 1600, 820, 160, vol)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, 0, 34); cam.rotation_euler = (math.radians(90), 0, 0); cam.data.angle = math.radians(84); cam.data.shift_y = .17; cam.data.clip_end = 5000
sc.render.resolution_x, sc.render.resolution_y = 2400, 1600
sc.view_settings.view_transform = "Standard"
sc.render.filepath = os.getcwd() + "/.house-assets/city.png"; bpy.ops.render.render(write_still=True)
