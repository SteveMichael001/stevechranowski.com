"""Builds the Daily Deposits counter in Blender.

  blender -b --factory-startup -P build.py -- model    # counter.blend
  blender -b counter.blend -P build.py -- render 0 0 0 # Cycles picture
  blender -b counter.blend -P build.py -- bake         # textures + counter.glb

Units: drum radius = 1. Front of the counter faces +Z, up is +Y (three.js axes).
"""
import bpy, bmesh, math, re, sys, os
import numpy as np
from mathutils import Vector, Matrix
from mathutils.geometry import delaunay_2d_cdt

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["none"]
STEP = math.tau / 10
DRUM_W, GAP = 0.70, 0.05
PITCH = DRUM_W + GAP
DIGIT_H, CAP = 0.50, 710
WIN_X, WIN_Y = 1.5 * PITCH + 0.02, 0.60
HALF_W, HALF_H, FRONT, BACK = WIN_X + 0.46, 1.08, 1.08, -0.35
STEEL = (0.50, 0.475, 0.44, 1)


def link(ob, col=None):
    bpy.context.scene.collection.objects.link(ob); return ob

def from_bm(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new(name, me))

def active(ob):
    bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob

def apply(ob):
    active(ob)
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def boolean(ob, cutter):
    m = ob.modifiers.new("b", "BOOLEAN"); m.object = cutter; m.solver = "EXACT"; m.operation = "DIFFERENCE"
    apply(ob); bpy.data.objects.remove(cutter)

def smooth(ob, deg=32):
    active(ob); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def box(name, x, y, z0, z1):
    bm = bmesh.new()
    v = [bm.verts.new((sx * x, sy * y, z)) for z in (z0, z1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): bm.faces.new([v[i] for i in f])
    return from_bm(name, bm)

def frustum(name, x0, y0, z0, x1, y1, z1):
    ob = box(name, 1, 1, 0, 1)
    for v in ob.data.vertices:
        x, y, z = (x0, y0, z0) if v.co.z < .5 else (x1, y1, z1)
        v.co = (math.copysign(x, v.co.x), math.copysign(y, v.co.y), z)
    return ob

def lathe(name, profile, n=96, ripple=None):
    """Turns (x, r) points around the X axis. ripple(i, k) scales the radius for knurling."""
    bm = bmesh.new(); rings = []
    for k, (x, r) in enumerate(profile):
        rings.append([bm.verts.new((x, (r * (ripple(i, k) if ripple else 1)) * math.sin(math.tau * i / n),
                                    (r * (ripple(i, k) if ripple else 1)) * math.cos(math.tau * i / n))) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return from_bm(name, bm)

def digit_outlines():
    src = open(os.path.join(HERE, "digits.ts")).read()
    paths = re.findall(r'"(M[^"]+)"', src); out = []
    for p in paths:
        loops, cur = [], None
        for c, a in re.findall(r"([MLHVQZ])([^MLHVQZ]*)", p):
            n = [float(v) for v in re.findall(r"-?\d+", a)]
            if c == "M": cur = [Vector(n)]; loops.append(cur)
            if c == "H": cur.append(Vector((n[0], cur[-1].y)))
            if c == "V": cur.append(Vector((cur[-1].x, n[0])))
            if c == "L": cur += [Vector(n[i:i + 2]) for i in range(0, len(n), 2)]
            if c == "Q":
                for i in range(0, len(n), 4):
                    p0, p1, p2 = cur[-1], Vector(n[i:i + 2]), Vector(n[i + 2:i + 4])
                    cur += [p0 * (1 - t) ** 2 + p1 * 2 * t * (1 - t) + p2 * t * t for t in (k / 5 for k in range(1, 6))]
        s = DIGIT_H / CAP; xs = [v.x for l in loops for v in l]; mid = (min(xs) + max(xs)) / 2
        loops = [[Vector(((v.x - mid) * s, (v.y - CAP / 2) * s)) for v in l] for l in loops]
        out.append([l[:-1] if (l[0] - l[-1]).length < 1e-6 else l for l in loops])
    return out

def digit_mesh(name, loops, value, r0, r1=None):
    """A digit bent around the drum: a skin at r0, or a solid from r0 to r1."""
    pts = [v for l in loops for v in l]; edges, k = [], 0
    for l in loops: edges += [(k + i, k + (i + 1) % len(l)) for i in range(len(l))]; k += len(l)
    co, _, tris, *_ = delaunay_2d_cdt(pts, edges, [], 2, 1e-6)
    bm = bmesh.new(); vs = [bm.verts.new((v.x, v.y, 0)) for v in co]
    for t in tris:
        c = (co[t[0]] + co[t[1]] + co[t[2]]) / 3
        inside = sum((p.y > c.y) != (q.y > c.y) and c.x < (q.x - p.x) * (c.y - p.y) / (q.y - p.y) + p.x for l in loops for p, q in zip(l, l[1:] + l[:1]))
        if inside % 2: bm.faces.new([vs[i] for i in t])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    ob = link(bpy.data.objects.new(name, bpy.data.meshes.new(name)))
    for i in range(-6, 7):
        y = i * 0.05 + 0.003
        while any(abs(v.co.y - y) < 6e-4 for v in bm.verts): y += 7e-4
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, y, 0), plane_no=(0, 1, 0), dist=1e-6)
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    bend = lambda c, r: Vector((c.x, r * math.sin(c.y), r * math.cos(c.y)))
    if r1 is None:
        for v in bm.verts: v.co = bend(v.co, r0)
    else:
        flat = bm; bm = bmesh.new(); flat.verts.index_update()
        lo = [bm.verts.new(bend(v.co, r0)) for v in flat.verts]; hi = [bm.verts.new(bend(v.co, r1)) for v in flat.verts]
        for f in flat.faces:
            q = [v.index for v in f.verts]; bm.faces.new([hi[i] for i in q]); bm.faces.new([lo[i] for i in q[::-1]])
        for e in flat.edges:
            if e.is_boundary:
                l = e.link_loops[0]; p, q = l.vert.index, l.link_loop_next.vert.index; bm.faces.new((lo[p], lo[q], hi[q], hi[p]))
        flat.free()
    # Digit n sits n steps below the front, so rolling forward counts up.
    bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(value * STEP, 3, "X"))
    bm.normal_update()
    if r1 is None:
        for f in bm.faces:
            if f.normal.dot(Vector((0, f.calc_center_median().y, f.calc_center_median().z))) < 0: f.normal_flip()
    bm.to_mesh(ob.data); bm.free(); return ob


# ---------- materials ----------
def nodes(name):
    m = bpy.data.materials.new(name); m.use_fake_user = True; m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    return m, t

def new(t, kind, **kw):
    n = t.nodes.new(kind)
    for k, v in kw.items(): setattr(n, k, v)
    return n

def mathn(t, op, a, b=None, clamp=False):
    n = new(t, "ShaderNodeMath", operation=op, use_clamp=clamp)
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: t.links.new(v, n.inputs[i])
    return n.outputs[0]

def ramp(t, v, lo, hi):
    n = new(t, "ShaderNodeMapRange", interpolation_type="SMOOTHSTEP"); t.links.new(v, n.inputs["Value"])
    n.inputs["From Min"].default_value = lo; n.inputs["From Max"].default_value = hi
    return n.outputs["Result"]

def mix(t, f, a, b, color=False):
    n = new(t, "ShaderNodeMix", data_type="RGBA" if color else "FLOAT")
    i, j = (6, 7) if color else (2, 3); t.links.new(f, n.inputs[0])
    for k, v in ((i, a), (j, b)):
        if hasattr(v, "is_output"): t.links.new(v, n.inputs[k])
        else: n.inputs[k].default_value = v
    return n.outputs[2 if color else 0]

def noise(t, co, scale, detail=4, rough=.55):
    n = new(t, "ShaderNodeTexNoise"); t.links.new(co, n.inputs["Vector"])
    n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough
    return n.outputs[0]

def painted(name, paint, paint_rough, bevel, wear_at, crinkle):
    """Black paint over steel. The paint is worn through on the edges."""
    m, t = nodes(name); L = t.links
    co = new(t, "ShaderNodeTexCoord").outputs["Object"]; geo = new(t, "ShaderNodeNewGeometry")
    # Edge mask: how far a rounded normal turns away from the real one.
    wide = new(t, "ShaderNodeBevel", samples=16); wide.inputs["Radius"].default_value = bevel * 2.2
    dot = new(t, "ShaderNodeVectorMath", operation="DOT_PRODUCT"); L.new(wide.outputs[0], dot.inputs[0]); L.new(geo.outputs["Normal"], dot.inputs[1])
    edge = mathn(t, "SUBTRACT", 1, dot.outputs["Value"])
    # Outside corners only, so wear never shows up in the grooves.
    ao = new(t, "ShaderNodeAmbientOcclusion", inside=False, samples=16, only_local=True); ao.inputs["Distance"].default_value = .05
    edge = mathn(t, "MULTIPLY", edge, ramp(t, ao.outputs["AO"], .55, .9))
    patch = mathn(t, "ADD", mathn(t, "MULTIPLY", noise(t, co, 3.1, 5, .62), 1.0), mathn(t, "MULTIPLY", noise(t, co, 24, 4, .7), .55))
    wear = ramp(t, mathn(t, "ADD", mathn(t, "MULTIPLY", edge, 2.2), mathn(t, "SUBTRACT", patch, wear_at)), 0, .06)
    wear = mathn(t, "MULTIPLY", wear, ramp(t, edge, .008, .03))
    smudge = noise(t, co, 2.3, 6, .6)
    color = mix(t, wear, mix(t, smudge, paint, tuple(c * 1.5 for c in paint[:3]) + (1,), True), STEEL, True)
    rough = mix(t, wear, mathn(t, "ADD", paint_rough - .09, mathn(t, "MULTIPLY", smudge, .18)), mathn(t, "ADD", .22, mathn(t, "MULTIPLY", noise(t, co, 40), .2)))
    soft = new(t, "ShaderNodeBevel", samples=16); soft.inputs["Radius"].default_value = bevel
    if crinkle:
        warp = new(t, "ShaderNodeVectorMath", operation="ADD"); nz = new(t, "ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 9
        L.new(co, nz.inputs["Vector"]); sc = new(t, "ShaderNodeVectorMath", operation="SCALE"); sc.inputs["Scale"].default_value = .07
        L.new(nz.outputs[1], sc.inputs[0]); L.new(co, warp.inputs[0]); L.new(sc.outputs[0], warp.inputs[1])
        vo = new(t, "ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE"); vo.inputs["Scale"].default_value = 33; L.new(warp.outputs[0], vo.inputs["Vector"])
        height = mathn(t, "MULTIPLY", ramp(t, vo.outputs["Distance"], 0, .34), mathn(t, "SUBTRACT", 1, mathn(t, "MULTIPLY", wear, .8)))
        strength, dist = .5, .010
    else:
        height = mathn(t, "SUBTRACT", noise(t, co, 60, 3), mathn(t, "MULTIPLY", wear, .5)); strength, dist = .35, .004
    bump = new(t, "ShaderNodeBump"); bump.inputs["Strength"].default_value = strength; bump.inputs["Distance"].default_value = dist
    L.new(height, bump.inputs["Height"]); L.new(soft.outputs[0], bump.inputs["Normal"])
    p = new(t, "ShaderNodeBsdfPrincipled"); L.new(color, p.inputs["Base Color"]); L.new(wear, p.inputs["Metallic"]); L.new(rough, p.inputs["Roughness"]); L.new(bump.outputs[0], p.inputs["Normal"])
    out = new(t, "ShaderNodeOutputMaterial", name="Out"); L.new(p.outputs[0], out.inputs[0])
    for key, sock in (("base", color), ("metal", wear), ("rough", rough)):
        e = new(t, "ShaderNodeEmission", name="bake_" + key); L.new(sock, e.inputs[0])
    aob = new(t, "ShaderNodeAmbientOcclusion", samples=32); aob.inputs["Distance"].default_value = .6
    e = new(t, "ShaderNodeEmission", name="bake_ao"); L.new(aob.outputs["AO"], e.inputs[0]); p.name = "PBR"
    return m

def plain(name, color, rough, metal=0):
    m, t = nodes(name); p = new(t, "ShaderNodeBsdfPrincipled"); o = new(t, "ShaderNodeOutputMaterial"); t.links.new(p.outputs[0], o.inputs[0])
    p.inputs["Base Color"].default_value = color; p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal
    return m


def drop(ob, test):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if test(f, f.calc_center_median())], context="FACES")
    bm.to_mesh(ob.data); bm.free()

def unroll(ob, w):
    """Rolls the drum out flat in three rows. Engraved walls fold into the digit, where the paint hides the gap."""
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update(); uv = bm.loops.layers.uv.verify()
    radial = lambda c: Vector((0, c.y, c.z)).normalized()
    wall = {f for f in bm.faces if abs(f.normal.dot(radial(f.calc_center_median()))) < .3}
    row, size = math.tau / 3, 2.46
    for f in bm.faces:
        a = math.atan2(-f.calc_center_median().y, f.calc_center_median().z) % math.tau; k = min(2, int(a / row))
        for l in f.loops:
            c = l.vert.co; r = math.hypot(c.y, c.z); t = math.atan2(-c.y, c.z) % math.tau
            if t - a > math.pi: t -= math.tau
            if a - t > math.pi: t += math.tau
            x = c.x
            if f in wall:
                n = sum((g.normal for g in l.vert.link_faces if g in wall), Vector()).normalized(); up = Vector((0, -math.cos(t), -math.sin(t)))
                x += n.x * (1 - r) * 1.2; t += n.dot(up) * (1 - r) * 1.2
            elif r < .9995: x += math.copysign(.02, x)
            l[uv].uv = ((t - k * row + .15) / size, (x + w + .05 + k * (2 * w + .1)) / size)
    bm.to_mesh(ob.data); bm.free()


def model():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    enamel = painted("drum", (.0075, .007, .0065, 1), .42, .011, 1.02, False)
    crinkle = painted("housing", (.0095, .009, .0083, 1), .5, .018, .95, True)
    steel = plain("steel", STEEL, .3, 1); lit = plain("lit", (.87, .81, .71, 1), .55); dim = plain("dim", (.115, .108, .098, 1), .6)

    # Drum: a turned cylinder with chamfered rims and engraved digits.
    w, c = DRUM_W / 2, .028
    drum = lathe("drum", [(-w, .9), (-w, 1 - c), (-w + c, 1), (w - c, 1), (w, 1 - c), (w, .9)], 120)
    outlines = digit_outlines()
    cuts = [digit_mesh("cut", loops, v, .97, 1.06) for v, loops in enumerate(outlines)]
    active(cuts[0]); [c.select_set(True) for c in cuts]; bpy.ops.object.join(); boolean(drum, bpy.context.object)
    drum.data.materials.clear(); drum.data.materials.append(enamel); smooth(drum)
    for v, loops in enumerate(outlines):
        d = digit_mesh(f"digit{v}", loops, v, .982); d.data.materials.clear(); d.data.materials.append(dim); smooth(d, 60); d.parent = drum

    # Housing: a cast block, rounded, with a bevelled window and a hollow inside.
    h = box("housing", HALF_W, HALF_H, BACK, FRONT)
    active(h); b = h.modifiers.new("r", "BEVEL"); b.width = .13; b.segments = 5; b.limit_method = "ANGLE"; apply(h)
    boolean(h, box("c", WIN_X + .12, 1.02, BACK - .2, .90))
    boolean(h, box("c", WIN_X, WIN_Y, .5, 1.3))
    boolean(h, frustum("c", WIN_X, WIN_Y, .965, WIN_X + .2, WIN_Y + .2, 1.165))
    # A shallow step around the window, like a machined seat.
    screws = [(sx * (HALF_W - .2), sy * (HALF_H - .2)) for sx in (-1, 1) for sy in (-1, 1)]
    for x, y in screws:
        s = lathe("c", [(-.03, .108), (.2, .108)], 40); s.data.transform(Matrix.Translation((x, y, FRONT)) @ Matrix.Rotation(-math.pi / 2, 4, "Y")); boolean(h, s)
    h.data.materials.clear(); h.data.materials.append(crinkle); smooth(h)

    sc = []
    for i, (x, y) in enumerate(screws):
        s = lathe("screw", [(-.03, .094), (.005, .094), (.022, .078), (.026, .05), (.027, .004)], 40)
        s.data.transform(Matrix.Rotation(-math.pi / 2, 4, "Y")); boolean(s, box("c", .13, .012, -.001, .2))
        s.data.transform(Matrix.Translation((x, y, FRONT)) @ Matrix.Rotation((.5, 2.1, 1.2, 2.75)[i], 4, "Z")); sc.append(s)
    active(sc[0]); [s.select_set(True) for s in sc]; bpy.ops.object.join(); screw = bpy.context.object; screw.name = "screws"
    screw.data.materials.clear(); screw.data.materials.append(steel); smooth(screw)

    # Knob: a collar, a shaft and a knurled grip.
    n = 144; rip = lambda i, k: 1 - (.045 if k in (2, 3) and i % 4 in (2, 3) else 0)
    x0 = HALF_W
    knob = lathe("knob", [(.17, .25), (.17, .27), (.2, .30), (.46, .30), (.49, .27), (.49, .2), (.475, .18), (.475, .02)], n, rip)
    shaft = lathe("shaft", [(-.1, .085), (.2, .085)], 48); collar = lathe("collar", [(-.05, .17), (.03, .17), (.045, .155), (.045, .05)], 64)
    active(knob); shaft.select_set(True); collar.select_set(True); bpy.ops.object.join()
    knob.location = (x0, 0, .36); knob.data.materials.clear(); knob.data.materials.append(steel); smooth(knob)
    # Drop what nobody can see: drum sides, engraving floors, the inside and back of the housing.
    drop(drum, lambda f, c: abs(f.normal.x) > .99 and abs(abs(c.x) - w) < 1e-4 or math.hypot(c.y, c.z) < .9715 and f.normal.dot(Vector((0, c.y, c.z)).normalized()) > .9)
    drop(h, lambda f, c: c.z < BACK + .001 or all(abs(v.co.x) < WIN_X + .125 and abs(v.co.y) < 1.025 and v.co.z < .901 for v in f.verts))
    unroll(drum, w)
    active(h); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.004, area_weight=.3); bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.data.objects: print(o.name, len(o.data.vertices), len(o.data.polygons))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "counter.blend"))


def lights(sc):
    # Two softboxes and a low fill, in a cream room: dark metal needs something bright to reflect.
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.9, .85, .77, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .35
    for loc, size, power in (((-3.6, 4.6, 4.4), (2.6, 2.6), 520), ((4.8, .6, 3.2), (.8, 4), 120), ((0, -5, 2.5), (5, 1), 90)):
        l = bpy.data.lights.new("k", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = power; l.color = (1, .965, .91)
        o = link(bpy.data.objects.new("k", l)); o.location = loc; o.rotation_euler = (Vector((0, 0, .4)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

def cycles(sc, samples):
    sc.render.engine = "CYCLES"; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = True
    sc.cycles.device = "GPU"

def render(digits, samples=96):
    sc = bpy.context.scene; cycles(sc, samples); lights(sc)
    root = link(bpy.data.objects.new("root", None)); drum = bpy.data.objects["drum"]
    for i, d in enumerate(digits):
        g = drum.copy(); link(g); g.location.x = (i - 1) * PITCH; g.rotation_euler.x = -d * STEP; g.parent = root
        for v in range(10):
            c = bpy.data.objects[f"digit{v}"].copy(); c.data = c.data.copy(); link(c); c.parent = g
            if v == d: c.data.materials[0] = bpy.data.materials["lit"]
    for v in range(10): bpy.data.objects[f"digit{v}"].hide_render = True
    drum.hide_render = True
    for n in ("housing", "screws", "knob"): bpy.data.objects[n].parent = root
    page = box("page", 30, 30, -1.0, -.8); page.data.materials.append(plain("page", (.905, .866, .80, 1), .9))
    root.rotation_euler = (.13, -.22, 0)
    cam = bpy.data.cameras.new("c"); cam.angle = math.radians(24); co = link(bpy.data.objects.new("c", cam)); co.location = (.1, .1, 11); sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = 1200, 800; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.filepath = os.path.join(OUT, "cycles.png"); bpy.ops.render.render(write_still=True)


if ARGS[0] == "model": model()
if ARGS[0] == "render": render([int(a) for a in ARGS[1:4]])
if ARGS[0] == "bake":
    exec(open(os.path.join(HERE, "bake.py")).read())
