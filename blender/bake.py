import time
sc = bpy.context.scene; sc.render.engine = "CYCLES"
RES = {"drum": int(ARGS[1]) if len(ARGS) > 1 else 768, "housing": int(ARGS[2]) if len(ARGS) > 2 else 1536}
cycles(sc, 48); sc.cycles.use_denoising = False
sc.render.bake.margin = 8

def image(name, res, h=None, data=True):
    im = bpy.data.images.new(name, res, h or res, alpha=False)
    im.colorspace_settings.name = "Non-Color" if data else "sRGB"; return im

def save(im, name, q):
    s = sc.render.image_settings; im.file_format = "PNG"; im.filepath_raw = os.path.join(OUT, name + ".png"); im.save()

def bake(ob, mat, im, key):
    t = mat.node_tree; out = t.nodes["Out"]; n = t.nodes.get("target") or new(t, "ShaderNodeTexImage", name="target")
    n.image = im; t.nodes.active = n
    src = "PBR" if key == "normal" else "bake_" + key
    t.links.new(t.nodes[src].outputs[0], out.inputs[0]); active(ob); s = time.time()
    bpy.ops.object.bake(type="NORMAL" if key == "normal" else "EMIT"); print("BAKED", ob.name, key, round(time.time() - s))
    t.links.new(t.nodes["PBR"].outputs[0], out.inputs[0])

pix = lambda im: np.array(im.pixels[:], dtype=np.float32).reshape(-1, 4)
drum = bpy.data.objects["drum"]; copies = []
for name in ("drum", "housing"):
    ob = bpy.data.objects[name]; mat = bpy.data.materials[name]; r = RES[name]
    if name == "housing":
        for i in (-1, 1): c = drum.copy(); link(c); c.location.x = i * PITCH; copies.append(c)
    maps = {}
    for key in ("metal", "rough", "normal") + (("ao",) if name == "housing" else ()):
        maps[key] = image(f"{name}_{key}", r, data=True); bake(ob, mat, maps[key], key)
    orm = image(name + "_orm", r); a = np.ones((r * r, 4), np.float32)
    if "ao" in maps: a[:, 0] = pix(maps["ao"])[:, 0]
    a[:, 1] = pix(maps["rough"])[:, 0]; a[:, 2] = pix(maps["metal"])[:, 0]; orm.pixels[:] = a.ravel()
    for im, k in ((orm, "orm"), (maps["normal"], "normal")): save(im, f"{name}_{k}", 90)
for c in copies: bpy.data.objects.remove(c)

# The page shadow: the same page lit with and without the counter.
def shadow():
    lights(sc); page = box("page", 1, 1, -1, 0); page.data.transform(Matrix.Diagonal((4, 3, 1, 1)))
    page.data.transform(Matrix.Translation((0, 0, -.8)))
    m = plain("p", (.9, .9, .9, 1), 1); page.data.materials.append(m)
    uv = page.data.uv_layers.new(name="u")
    for p in page.data.polygons:
        for li in p.loop_indices:
            c = page.data.vertices[page.data.loops[li].vertex_index].co; uv.data[li].uv = ((c.x + 4) / 8, (c.y + 3) / 6) if p.normal.z > .5 else (0, 0)
    sc.cycles.samples = 512; res = []
    root = link(bpy.data.objects.new("root", None))
    for o in list(bpy.data.objects):
        if o.name in ("housing", "screws", "knob"): o.parent = root
        if o.name.startswith("d"): o.hide_render = True
    root.rotation_euler = (.13, -.22, 0)
    for k in (0, 1):
        for n in ("housing", "screws", "knob"): bpy.data.objects[n].hide_render = bool(k)
        im = image(f"s{k}", 256, 192); im = bpy.data.images.new(f"s{k}", 256, 192, float_buffer=True); im.colorspace_settings.name = "Non-Color"
        n = new(m.node_tree, "ShaderNodeTexImage"); n.image = im; m.node_tree.nodes.active = n; active(page)
        sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False
        bpy.ops.object.bake(type="DIFFUSE"); res.append(pix(im)[:, 0])
    a = np.clip(1 - res[0] / np.maximum(res[1], 1e-4), 0, 1); o = image("shadow", 256, 192); q = np.ones((len(a), 4), np.float32); q[:, :3] = a[:, None]; o.pixels[:] = q.ravel(); save(o, "shadow", 90)
    root.rotation_euler = (0, 0, 0)
    print("SHADOW max", a.max(), "edge", a.reshape(192, 256)[0].max(), a.reshape(192, 256)[:, -1].max(), a.reshape(192, 256)[-1].max(), a.reshape(192, 256)[:, 0].max())
    bpy.data.objects.remove(page)
    for o in bpy.data.objects: o.hide_render = False
shadow()

# Geometry only. The site puts the textures on, so shared settings live in one place.
for o in list(bpy.data.objects):
    if o.type != "MESH": bpy.data.objects.remove(o); continue
    o.parent = None; o.data.materials.clear()
    if o.name not in ("drum", "housing"):
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "counter-raw.glb"), export_format="GLB", export_yup=False, export_materials="NONE", export_apply=True)
