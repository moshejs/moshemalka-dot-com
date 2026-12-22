"""The front door and the blue hall round it."""
import sys
from entrykitchen import *

SIDE = math.pi / 2  # turns what faces -z to face -x, off the side wall

def door():
    d0, d1, top = FDOOR
    mid = (d0 + d1) / 2
    span(d0 + 0.003, d1 - 0.003, 0.014, top - 0.003, FRONT + 0.012, FRONT + 0.057, "entry-door", 0.003, 2)
    # the lining the door shuts into, then a flat casing with a bead round it
    # (it stays behind the casing: 2 mm in front, it was a thread of light and dark)
    for x in (d0 - 0.007, d1 + 0.007):
        span(x - 0.008, x + 0.008, 0, top, FRONT + 0.001, FRONT + 0.1, "trim", 0)
    span(d0, d1, top - 0.001, top + 0.015, FRONT + 0.001, FRONT + 0.1, "trim", 0)
    prof = [(0, 0), (0, 0.012), (0.003, 0.016), (0.046, 0.018), (0.05, 0.023), (0.06, 0.025), (0.066, 0.021), (0.066, 0)]
    moulding([(d1, 0), (d1, top), (d0, top), (d0, 0)], prof, lambda a, b, d: (a, b, FRONT - d), "trim")
    span(d0, d1, 0, 0.012, FRONT - 0.03, FRONT + 0.09, "walnut", 0.004, 2)  # threshold
    # brass knob on a round rose
    x, y = d1 - 0.075, 0.98
    turned = [(0, 0), (0.031, 0), (0.031, 0.003), (0.027, 0.007), (0.013, 0.009), (0.0105, 0.014), (0.0105, 0.028), (0.016, 0.034),
              (0.025, 0.041), (0.0285, 0.05), (0.0275, 0.059), (0.021, 0.066), (0.012, 0.0685), (0.011, 0.0675), (0, 0.0682)]
    k = lathe(turned, (0, 0, 0), "brass", 32)
    k.rotation_euler, k.location = (-math.pi / 2, 0, 0), P(x, y, FRONT + 0.012)
    for yy in (0.24, 1.02, 1.8):  # hinges
        cyl(0.0075, 0.1, (d0 + 0.004, yy, FRONT + 0.003), "kitchen-steel", 12, 0.0015)
        for e in (-0.053, 0.053):
            cyl(0.0055, 0.006, (d0 + 0.004, yy + e, FRONT + 0.003), "kitchen-steel", 10)
        span(d0 + 0.006, d0 + 0.03, yy - 0.048, yy + 0.048, FRONT + 0.009, FRONT + 0.0125, "kitchen-steel", 0, bake="vc")

def cabinet():
    """Narrow and white, with a moulded top and two drawers that tip out."""
    z0, z1, h = 4.44, 5.06, 1.06
    x0 = X - 0.19
    span(x0, X, 0.0, h - 0.02, z0 + 0.014, z1 - 0.014, "entry-door", 0)  # inside its stiles, not level with them
    span(x0 - 0.022, X, h - 0.022, h, z0 - 0.014, z1 + 0.014, "entry-door", 0.009, 4)
    span(x0 - 0.007, X, h - 0.032, h - 0.02, z0 + 0.003, z1 - 0.003, "entry-door", 0.005, 3)
    span(x0 - 0.012, X, h - 0.122, h - 0.104, z0 - 0.002, z1 + 0.002, "entry-door", 0.008, 4)
    # stiles and rails, the drawer fronts set in between them
    face = lambda y0, y1, a, b, d: span(x0 - d, x0 + 0.004, y0, y1, a, b, "entry-door", 0.0022, 2)
    face(0, h - 0.118, z0 + 0.012, z0 + 0.052, 0.011)
    face(0, h - 0.118, z1 - 0.052, z1 - 0.012, 0.011)
    for y0, y1 in ((0, 0.075), (0.485, 0.52), (0.915, h - 0.118)):
        face(y0, y1, z0 + 0.052, z1 - 0.052, 0.011)
    for y0, y1 in ((0.078, 0.482), (0.523, 0.912)):
        # pushed into the frame all round: the step between them is the line you see
        face(y0 - 0.008, y1 + 0.008, z0 + 0.047, z1 - 0.047, 0.006)
        k = lathe([(0, 0), (0.007, 0), (0.006, 0.01), (0.012, 0.016), (0.0145, 0.021), (0.012, 0.026), (0, 0.028)], (0, 0, 0), "kitchen-steel", 20)
        k.rotation_euler, k.location = (0, -math.pi / 2, 0), P(x0 - 0.006, y1 - 0.075, (z0 + z1) / 2)
    return h

def tray(y):
    """Black marble, long and round-ended, with a pair of sunglasses in it."""
    n, L, W = 20, 0.082, 0.062
    def ring(r, h):
        return [(math.cos(a) * r, h, math.copysign(L, math.sin(a)) + math.sin(a) * r) for a in ((i + 0.5) / (2 * n) * math.tau for i in range(2 * n))]
    r = [ring(W - 0.004, 0), ring(W, 0.003), ring(W, 0.021), ring(W - 0.002, 0.024), ring(W - 0.007, 0.024), ring(W - 0.009, 0.022), ring(W - 0.011, 0.009), ring(W - 0.014, 0.008)]
    t = ring_mesh(r, "entry-marble", "tray", smooth=50, uv=True)
    gather([t], (X - 0.105, y, 4.66), 0.12)
    # wire frames, arms folded behind
    obs = []
    for s in (-1, 1):
        lens = outline([(s * 0.036 - 0.026, -0.016, 0.01), (s * 0.036 + 0.026, -0.016, 0.01), (s * 0.036 + 0.028, 0.017, 0.011), (s * 0.036 - 0.028, 0.017, 0.011)], 4)
        obs.append(paint(sheet(lens, 0.0016, (0, 0, 0), "kitchen-gloss", 0, stand=True, bake="vc"), "coffee"))
        c = Vector((s * 0.036, 0))
        rim = [((a - c.x) * 1.04 + c.x, b * 1.06, 0.0008) for a, b in lens]
        obs.append(sweep(rim + rim[:1], 0.0014, "black", 6))
        obs.append(sweep(smooth_path([(s * 0.064, 0.01, 0.001), (s * 0.068, 0.009, 0.008), (s * 0.03, 0.006, 0.016), (-s * 0.035, 0.0, 0.014 + s * 0.002), (-s * 0.052, -0.012, 0.014 + s * 0.002)], 4), 0.0015, "black", 6))
    obs.append(sweep(smooth_path([(-0.009, 0.004, 0), (0, 0.009, -0.002), (0.009, 0.004, 0)], 4), 0.0014, "black", 6))
    for o in obs:
        o.matrix_basis = Matrix.Rotation(0.6, 4, "X") @ o.matrix_basis
    gather(obs, (X - 0.108, y + 0.0235, 4.655), SIDE - 0.25)

def figurine(y):
    """The bearded one in the robe, with his tablet. Modelled facing -z."""
    groove = lambda k, a, f=1.0: (lambda d: 1 + a * math.sin(math.atan2(d.x, d.z) * k + d.y * 5 * f))
    robe = lambda d: 1 + 0.09 * max(0, -d.y) * (1 - d.y ** 2) + 0.012 * math.sin(math.atan2(d.x, d.z) * 9 + d.y * 3)
    obs = [blob((0, 0.04, 0), (0.056, 0.05, 0.047), "robe", n=26, m=12, shape=robe)]
    obs.append(paint(disc(0.04, 0.008, (0, 0.004, 0), "entry-paint", 24), "robe"))
    obs.append(blob((0.004, 0.044, -0.0235), (0.024, 0.028, 0.029), "navy", n=16, m=10))
    obs.append(blob((0, 0.104, -0.006), (0.0245, 0.029, 0.025), "skin", n=18, m=12))
    # hair: a cap behind the face, long at the sides
    obs.append(blob((0, 0.112, 0.0035), (0.0295, 0.028, 0.027), "hair", n=30, m=12, shape=groove(14, 0.02, 1.6)))
    for s in (-1, 1):
        obs.append(blob((s * 0.0245, 0.093, -0.004), (0.009, 0.026, 0.017), "hair", n=14, m=8, shape=groove(6, 0.06, 2)))
        obs.append(blob((s * 0.0095, 0.1135, -0.0285), (0.0075, 0.0022, 0.0028), "hair", n=10, m=6))
        obs.append(blob((s * 0.0095, 0.1075, -0.0293), (0.0024, 0.0026, 0.0016), "ink", n=10, m=6))
        obs.append(sweep(smooth_path([(s * 0.002, 0.0985, -0.034), (s * 0.01, 0.0965, -0.0335), (s * 0.0185, 0.0885, -0.026)], 4), [0.0022, 0.003, 0.0034, 0.0036, 0.0036, 0.0034, 0.003, 0.0022, 0.001], "entry-paint", 8))
        paint(obs[-1], "hair")
    # beard: three tiers of locks, each narrower than the one above
    for yy, w, h, zz, k in ((0.081, 0.0295, 0.0185, -0.0185, 17), (0.063, 0.0265, 0.0215, -0.0285, 15), (0.045, 0.02, 0.021, -0.038, 11)):
        obs.append(blob((0, yy, zz), (w, h, 0.0165), "hair", n=34, m=9, shape=groove(k, 0.045, 1.3)))
    # a duck's bill where the mouth would be
    obs.append(blob((0, 0.1025, -0.0325), (0.0033, 0.0055, 0.004), "orange", n=10, m=8))
    obs.append(blob((0, 0.0945, -0.0355), (0.0078, 0.0028, 0.0058), "orange", n=14, m=8))
    obs.append(blob((0, 0.0915, -0.0345), (0.0068, 0.0022, 0.0048), "orange", n=14, m=8))
    # sleeves and hands, holding the tablet across him
    for s, hand in ((1, (0.0285, 0.053, -0.05)), (-1, (-0.01, 0.0195, -0.062))):
        obs.append(paint(sweep(smooth_path([(s * 0.042, 0.058, 0.002), (s * 0.05, 0.047 if s > 0 else 0.038, -0.018), (hand[0] + s * 0.011, hand[1] - (0.002 if s > 0 else 0.0), hand[2] + 0.009)], 5),
                               [0.009, 0.0125, 0.0145, 0.0155, 0.016, 0.016, 0.0155, 0.0145, 0.0135, 0.0125, 0.0115], "entry-paint", 14), "robe"))
        obs.append(blob(hand, (0.0085, 0.0075, 0.0075), "skin", n=12, m=8))
        for f in range(3):
            obs.append(blob((hand[0] - s * 0.005, hand[1] + 0.0045 - f * 0.0045, hand[2] - 0.0045), (0.006, 0.0024, 0.0034), "skin", n=8, m=6))
    t = sheet(outline([(-0.012, -0.029, 0.001), (0.012, -0.029, 0.001), (0.012, 0.03, 0.0115), (-0.012, 0.03, 0.0115)], 6), 0.006, (0, 0, 0), "entry-paint", 0.0012, stand=True, bake="vc")
    marks = [t]
    for i in range(5):
        for s in (-1, 1):
            w = 0.0026 + (i * 3 + s) % 3 * 0.0011
            marks.append(box(w, 0.0011, 0.0008, (s * 0.0052, 0.018 - i * 0.0093, 0), "entry-paint", bake="vc"))
            marks.append(box(0.001, 0.003, 0.0008, (s * 0.0052 + w / 2, 0.0168 - i * 0.0093, 0), "entry-paint", bake="vc"))
    for i, o in enumerate(marks):
        paint(o, "ink" if i else "slate")
        o.matrix_basis = Matrix.Translation(P(0.0135, 0.039, -0.0625)) @ Matrix.Rotation(0.5, 4, "Y") @ Matrix.Rotation(-0.12, 4, "X") @ o.matrix_basis
    obs += marks
    gather(obs, (X - 0.1, y, 4.93), SIDE - 0.55, 1.12)

def ledge():
    """The picture ledge, and the print leaning on it: Kandinsky, "Composition 8"."""
    y, z0, z1 = 1.6, 4.38, 5.12
    span(X - 0.115, X, y - 0.015, y, z0, z1, "entry-door", 0.0015)
    span(X - 0.014, X, y - 0.001, y + 0.05, z0, z1, "entry-door", 0.0015)
    span(X - 0.129, X - 0.114, y - 0.015, y + 0.022, z0, z1, "entry-door", 0.002, 2)
    # a white mount, no frame. The picture is hung on it by the site (pictures/entry.ts:
    # its centre is 2 mm off this board, R @ P(0, h / 2, -0.002), and its lean is ours)
    w, h, t, foot = 0.72, 0.5, 0.006, 0.098
    lean = math.asin((foot - 0.004) / h)
    R = Matrix.Translation(P(X - foot, y + 0.002, 4.73)) @ Matrix.Rotation(SIDE, 4, "Z") @ Matrix.Rotation(lean, 4, "X")
    b = box(w, h, t, (0, h / 2, t / 2), "entry-door", 0.001, seg=1)
    b.matrix_basis = R @ b.matrix_basis
    if "preview" in sys.argv:
        m = bpy.data.materials.new("print")
        m.use_nodes = True
        i = m.node_tree.nodes.new("ShaderNodeTexImage")
        i.image = image(ROOT + "/public/house/wall/kandinsky.webp")
        m.node_tree.links.new(i.outputs["Color"], next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"])
        me = bpy.data.meshes.new("print")
        pw, ph = 0.27, 0.189
        me.from_pydata([P(a, h / 2 + q, -0.002) for a, q in ((pw, -ph), (-pw, -ph), (-pw, ph), (pw, ph))], [], [(0, 1, 2, 3)])
        me.uv_layers.new(name="UVMap").data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
        me.materials.append(m)
        o = bpy.data.objects.new("print", me)
        o.matrix_basis = R
        bpy.context.scene.collection.objects.link(o)
        tag(o, "vc")

def welcome():
    """The hook rail: WELCOME in raised white letters on mustard tin."""
    z, y = 4.75, 1.435
    span(X - 0.018, X, y - 0.125, y + 0.02, z - 0.205, z + 0.205, "entry-door", 0.004, 2)
    obs = [paint(box(0.5, 0.128, 0.006, (0, 0, 0), "entry-paint", 0.002, seg=2, bake="vc"), "mustard")]
    # a pressed line inside the edge
    a, b = 0.24, 0.054
    for x, yy, w, h in ((0, b, a * 2 + 0.004, 0.004), (0, -b, a * 2 + 0.004, 0.004), (a, 0, 0.004, b * 2 - 0.004), (-a, 0, 0.004, b * 2 - 0.004)):
        obs.append(paint(box(w, h, 0.003, (x, yy, -0.0035), "entry-paint", 0.0014, seg=2, bake="vc"), "mustard"))
    gather(obs, (X - 0.021, y, z), SIDE)
    cu = bpy.data.curves.new("welcome", "FONT")
    cu.body, cu.align_x, cu.align_y = "WELCOME", "CENTER", "CENTER"
    for f in ("/System/Library/Fonts/Supplemental/Rockwell.ttc", "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"):
        if os.path.exists(f):
            cu.font = bpy.data.fonts.load(f)
            break
    cu.size, cu.space_character, cu.extrude, cu.offset, cu.resolution_u = 0.1, 1.06, 0.0025, 0.0018, 2
    tmp = bpy.data.objects.new("welcome", cu)
    bpy.context.scene.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    bm = bmesh.new()
    bm.from_mesh(me)
    co = [v.co.x for v in bm.verts]
    k = 0.435 / (max(co) - min(co))
    mid, ys = (max(co) + min(co)) / 2, [v.co.y for v in bm.verts]
    for v in bm.verts:
        v.co = Vector(((v.co.x - mid) * k, (v.co.y - (max(ys) + min(ys)) / 2) * 0.072 / (max(ys) - min(ys)), v.co.z))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    for l in list(bm.loops.layers.uv):
        bm.loops.layers.uv.remove(l)
    bm.loops.layers.uv.new("UVMap")
    ob = paint(finish(bm, "welcome", "entry-paint", (0, 0, 0), 0, "vc", 30, uv=False), "white")
    ob.matrix_basis = Matrix(((0, 0, -1, X - 0.026), (-1, 0, 0, -z), (0, 1, 0, y), (0, 0, 0, 1)))
    for dz in (-0.155, 0, 0.155):  # double hooks, over the letters
        s = lambda d, yy: (X - 0.018 - d, y + yy, z + dz)
        r = lambda n, a, b: [a + (b - a) * i / (n - 1) for i in range(n)]
        up = smooth_path([s(0.002, -0.07), s(0.012, -0.058), s(0.019, -0.03), s(0.021, 0.0), s(0.026, 0.026), s(0.038, 0.043), s(0.052, 0.046)], 3)
        sweep(up, r(len(up), 0.0056, 0.0044), "kitchen-steel", 8)
        lo = smooth_path([s(0.002, -0.074), s(0.014, -0.084), s(0.027, -0.096), s(0.041, -0.092), s(0.047, -0.075), s(0.045, -0.062)], 3)
        sweep(lo, r(len(lo), 0.0056, 0.0044), "kitchen-steel", 8)
        for p in (up[-1], lo[-1]):
            lathe(ball(0.0068, 8), tuple(p), "kitchen-steel", 12)
        o = lathe([(0, 0), (0.0125, 0), (0.0115, 0.003), (0, 0.0045)], (0, 0, 0), "kitchen-steel", 20)
        o.rotation_euler, o.location = (0, -math.pi / 2, 0), P(X - 0.018, y - 0.072, z + dz)

def build():
    d0, d1, _ = FDOOR
    door()
    top = cabinet()
    tray(top)
    figurine(top)
    ledge()
    welcome()
    plate_switch((2.315, 1.2, FRONT - 0.003), 0, "switch")
    base([(WELL[0], WELL[2] + 0.02), (X, WELL[2] + 0.02), (X, FRONT), (d1 + 0.066, FRONT)])
    base([(d0 - 0.066, FRONT), (HALL + 0.1, FRONT), (HALL + 0.1, FRONT - STUB), (HALL, FRONT - STUB), (HALL, FRONT), (0.13, FRONT)])
    # ceiling light: an opal dome in a steel ring
    x, z = 1.72, 4.45
    lathe([(0, H - 0.085), (0.06, H - 0.081), (0.105, H - 0.066), (0.132, H - 0.042), (0.138, H - 0.02), (0.138, H - 0.012)], (x, 0, z), "shade", 40)
    lathe([(0.134, H - 0.024), (0.15, H - 0.024), (0.152, H - 0.02), (0.152, H), (0.134, H)], (x, 0, z), "kitchen-steel", 40)
    light("POINT", (x, H - 0.2, z), 34.0, (1, 0.8, 0.58), 0.12)
