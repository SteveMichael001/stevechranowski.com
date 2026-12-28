"""Renders the counter with blank wheels, from the camera that digits.ts draws for."""
import sys, os
sys.argv = [sys.argv[0], "--", "none"]; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import bpy; from build import *
w, c = DRUM_W / 2, .028
d = lathe("blank", [(-w, .9), (-w, 1 - c), (-w + c, 1), (w - c, 1), (w, 1 - c), (w, .9)], 180); d.data.materials.append(bpy.data.materials["drum"]); smooth(d)
sc = bpy.context.scene; cycles(sc, 128); lights(sc); root = link(bpy.data.objects.new("root", None))
for i in (-1, 0, 1): g = d.copy(); link(g); g.location.x = i * PITCH; g.parent = root
for o in bpy.data.objects:
    if o.name.startswith("digit") or o.name in ("drum", "blank"): o.hide_render = True
for n in ("housing", "screws", "knob"): bpy.data.objects[n].parent = root
back = box("lin", WIN_X + .1, 1, 0, .2); back.data.materials.append(plain("k", (.003, .003, .003, 1), .9)); back.parent = root
page = box("page", 30, 30, -1, -.8); page.data.materials.append(plain("page", (.905, .866, .80, 1), .9))
root.rotation_euler = (.13, -.22, 0)
cam = bpy.data.cameras.new("c"); cam.sensor_fit = "VERTICAL"; cam.angle = math.radians(24); co = link(bpy.data.objects.new("c", cam))
co.location = (.245, -.04, 3.16 / math.tan(math.radians(12)) / 2 + 1); sc.camera = co
sc.render.resolution_x, sc.render.resolution_y = 2400, 1600; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .35
sc.render.filepath = H + "/out/blank.png"; bpy.ops.render.render(write_still=True)
