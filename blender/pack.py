"""Packs out/counter-raw.glb into one small binary, and the textures into WebP."""
import json, struct, gzip, subprocess, os, sys
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); O = H + "/out/"; D = H + "/../src/components/deposit-ticker/model/"
os.makedirs(D, exist_ok=True)
b = open(O + "counter-raw.glb", "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); buf = b[28 + n:]
T = {5126: "<f4", 5123: "<u2", 5125: "<u4"}; C = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}
def acc(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; c = C[a["type"]]
    return np.frombuffer(buf, T[a["componentType"]], a["count"] * c, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, c)
S = 12000  # positions are stored in 1/12000 units
parts, blob = {}, b""
def put(a):
    global blob
    blob += b"\0" * (-len(blob) % 4); at = len(blob); blob += a.tobytes(); return [at, a.size]
for node in j["nodes"]:
    p = j["meshes"][node["mesh"]]["primitives"][0]; at = p["attributes"]
    pos = acc(at["POSITION"]) + np.array(node.get("translation", (0, 0, 0)), "f4"); assert abs(pos).max() * S < 32767, node["name"]
    d = {"position": put(np.round(pos * S).astype("<i2")), "normal": put(np.round(acc(at["NORMAL"]) * 127).astype("i1"))}
    if "TEXCOORD_0" in at: d["uv"] = put(np.round(acc(at["TEXCOORD_0"]).clip(0, 1) * 65535).astype("<u2"))
    d["index"] = put(acc(p["indices"]).ravel().astype("<u2")); parts[node["name"]] = d; print(node["name"], len(pos), len(acc(p["indices"])) // 3)
head = json.dumps(parts, separators=(",", ":")).encode(); head += b" " * (-len(head) % 4)
raw = struct.pack("<I", len(head)) + head + blob; z = gzip.compress(raw, 9, mtime=0)
open(D + "counter.bin", "wb").write(z); total = len(z); print("model", len(raw), "->", len(z))
sh = np.asarray(Image.open(O + "shadow.png").convert("L"), "f4"); h, w = sh.shape
y, x = np.mgrid[0:h, 0:w]; e = np.minimum.reduce([x, w - 1 - x, y, h - 1 - y]) / (h * .3); e = np.clip(e, 0, 1); e = e * e * (3 - 2 * e)
sh = np.clip((sh / 255 - .2) / .8, 0, 1) * 255  # keep the cast shadow, drop the faint haze around it
Image.fromarray((sh * e).astype("u1")).save(O + "shadow-faded.png")
for src, dst, size, q in (("housing_normal", "housing-normal", 1536, 60), ("housing_orm", "housing-surface", 1024, 78), ("drum_normal", "drum-normal", 768, 86), ("drum_orm", "drum-surface", 768, 82), ("shadow-faded", "shadow", 0, 96)):
    f = D + dst + ".webp"; subprocess.check_call(["cwebp", "-quiet", "-m", "6", "-q", str(q)] + (["-resize", str(size), str(size)] if size else []) + [O + src + ".png", "-o", f]); total += os.path.getsize(f); print(dst, os.path.getsize(f))
print("TOTAL", total)
