"""scene.json から Blender の場面を組み、Cycles で描く。
使い方：python3 blend_scene.py still out.png [frame]   /  python3 blend_scene.py anim outdir 96
光る効果（ブルーム）と周辺の暗がりは post.py で後から足す。"""
import bpy, bmesh, json, sys, math, os, numpy as np
from mathutils import Vector, Matrix
S = json.load(open("scene.json")); HX, HY, ZB = S["box"]
MODE, OUT = sys.argv[1], sys.argv[2]; NF = int(sys.argv[3]) if len(sys.argv) > 3 else 96
RES = {"hero": (1920, 1080), "anim": (960, 540), "test": (640, 360)}.get(MODE, (1280, 720))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = {"hero": 128, "anim": 20, "test": 8}.get(MODE, 40)
sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 24
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.film_transparent = False
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
W = bpy.data.worlds.new("w"); sc.world = W; W.use_nodes = True
bg = W.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.004, 0.010, 0.026, 1); bg.inputs[1].default_value = 1.0
# ---------- 材質 ----------
def mat(name, col, alpha=1.0, rough=0.45, emit=0.0, ecol=None, sss=0.0, trans=0.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Alpha"].default_value = alpha
    b.inputs["Emission Color"].default_value = (*(ecol or col), 1); b.inputs["Emission Strength"].default_value = emit
    b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Transmission Weight"].default_value = trans; b.inputs["Coat Weight"].default_value = coat
    if alpha < 1:
        # 縁を明るく（フレネル）：見る向きで透け方を変える
        lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.35
        mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = alpha; mr.inputs["To Max"].default_value = min(1, alpha * 3.2)
        nt.links.new(lw.outputs["Facing"], mr.inputs["Value"]); nt.links.new(mr.outputs["Result"], b.inputs["Alpha"])
    return m
M = {"epi": mat("epi", (0.80, 0.58, 0.40), .42, .35, .05), "pap": mat("pap", (0.95, 0.55, 0.52), .16, .5, .06), "ret": mat("ret", (0.92, 0.70, 0.64), .09, .6, .04),
     "fat": mat("fat", (0.98, 0.83, 0.42), .32, .3, .08), "subc": mat("subc", (0.95, 0.85, 0.55), .07, .6, .03),
     "art": mat("art", (0.75, 0.05, 0.07), 1, .25, .35, (0.9, 0.1, 0.1), sss=.3, coat=.6), "vein": mat("vein", (0.10, 0.20, 0.62), 1, .3, .25, (0.15, 0.3, 0.9), sss=.3, coat=.6),
     "cap": mat("cap", (0.85, 0.12, 0.12), .75, .3, .6, (1.0, 0.18, 0.15)), "rbc": mat("rbc", (0.80, 0.04, 0.05), 1, .3, .5, (1, .12, .1), sss=.4, coat=.4),
     "mel": mat("mel", (0.18, 0.09, 0.04), 1, .5, 0), "fib": mat("fib", (0.95, 0.93, 0.88), .18, .5, .12),
     "R": mat("R", (1, .2, .12), 1, .5, 5, (1, .22, .12)), "G": mat("G", (.2, 1, .35), 1, .5, 3.5, (.25, 1, .4)), "B": mat("B", (.15, .35, 1), 1, .5, 4, (.12, .32, 1)),
     "Rg": mat("Rg", (1, .2, .12), .22, .5, 1.2, (1, .22, .12)), "Gg": mat("Gg", (.2, 1, .35), .22, .5, .9, (.25, 1, .4)), "Bg": mat("Bg", (.25, .5, 1), .22, .5, 1.5, (.3, .55, 1)),
     "W": mat("W", (1, 1, 1), 1, .5, 3, (1, .97, .9)), "edge": mat("edge", (.7, .85, 1), 1, .5, 1.2, (.6, .8, 1))}
for k in ("epi", "pap", "ret", "fat", "subc", "fib", "cap", "Rg", "Gg", "Bg"): M[k].surface_render_method = 'BLENDED' if hasattr(M[k], "surface_render_method") else None
def link(ob): sc.collection.objects.link(ob); return ob
def mesh_ob(name, V, F, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.update()
    for p in me.polygons: p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me); ob.data.materials.append(m); return link(ob)
# ---------- 層の塊（上と下の面＋四方の壁） ----------
nx, ny = S["layers"]["grid"]; xs = np.linspace(-HX, HX, nx); ys = np.linspace(-HY, HY, ny)
def H(v): return np.array(v) if isinstance(v, list) else np.full((ny, nx), v)
def slab(name, ztop, zbot, m):
    T, B = H(ztop), H(zbot); V = []; F = []
    for Z in (T, B):
        for j in range(ny):
            for i in range(nx): V.append((xs[i], ys[j], Z[j, i]))
    o = nx * ny; idx = lambda j, i, b=0: b * o + j * nx + i
    for j in range(ny - 1):
        for i in range(nx - 1):
            F.append((idx(j, i), idx(j, i + 1), idx(j + 1, i + 1), idx(j + 1, i))); F.append((idx(j, i, 1), idx(j + 1, i, 1), idx(j + 1, i + 1, 1), idx(j, i + 1, 1)))
    ring = [(0, i) for i in range(nx)] + [(j, nx - 1) for j in range(1, ny)] + [(ny - 1, i) for i in range(nx - 2, -1, -1)] + [(j, 0) for j in range(ny - 2, 0, -1)]
    for k in range(len(ring)):
        a = ring[k]; b = ring[(k + 1) % len(ring)]; F.append((idx(*a), idx(*b), idx(*b, 1), idx(*a, 1)))
    return mesh_ob(name, V, F, m)
L = S["layers"]; slab("epidermis", L["surface"], L["dej"], M["epi"]); slab("papillary", L["dej"], L["pap_bot"], M["pap"])
slab("reticular", L["pap_bot"], L["ret_bot"], M["ret"]); slab("subcutis", L["ret_bot"], L["bottom"], M["subc"])
# 塊の縁の線（輪郭をはっきり）
def tube(name, pts, r, m, res=8, cap=True):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = cap
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    ob = bpy.data.objects.new(name, cu); cu.materials.append(m); return link(ob)
for z in (0.0, -0.3, -1.8, ZB):
    for a, b in (((-HX, -HY), (HX, -HY)), ((HX, -HY), (HX, HY)), ((-HX, -HY), (-HX, HY))):
        tube("edge", [(a[0], a[1], z), (b[0], b[1], z)], 0.0025, M["edge"])
for x, y in ((-HX, -HY), (HX, -HY), (HX, HY), (-HX, HY)): tube("edgev", [(x, y, 0.0), (x, y, ZB)], 0.0025, M["edge"])
# ---------- 血管・毛細血管・線維・脂肪・メラニン ----------
for v in S["vessels"]: tube(v["kind"], v["pts"], v["r"], M[v["kind"]])
for c in S["caps"]: tube("cap", c["pts"], c["r"], M["cap"])
for f in S["fibers"]: tube("fib", f, 0.006, M["fib"])
for x, y, z, r in S["fat"]:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z + r * .6), segments=24, ring_count=14); ob = bpy.context.active_object
    ob.scale = (1, 1, .7); ob.data.materials.append(M["fat"]); [setattr(p, "use_smooth", True) for p in ob.data.polygons]
bm = bmesh.new()
for x, y, z in S["melanin"]:
    t = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.006 * S["exag"]["melanin"]); bmesh.ops.translate(bm, vec=(x, y, z), verts=t["verts"])
me = bpy.data.meshes.new("mel"); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new("mel", me); me.materials.append(M["mel"]); link(ob)
# ---------- 赤血球（両面がくぼんだ円盤） ----------
def rbc_mesh():
    r0 = 0.0038 * S["exag"]["rbc"]; prof = []
    for k in range(13):
        t = k / 12; rr = r0 * t; th = 0.5 * r0 * (0.22 + 1.3 * t * t - 1.1 * t ** 4) * math.sqrt(max(1e-4, 1 - t * t)) + 1e-5; prof.append((rr, th))
    bm = bmesh.new(); n = 24
    top = [[bm.verts.new((rr * math.cos(2 * math.pi * a / n), rr * math.sin(2 * math.pi * a / n), th)) for a in range(n)] for rr, th in prof[1:]]
    bot = [[bm.verts.new((rr * math.cos(2 * math.pi * a / n), rr * math.sin(2 * math.pi * a / n), -th)) for a in range(n)] for rr, th in prof[1:]]
    ct = bm.verts.new((0, 0, prof[0][1])); cb = bm.verts.new((0, 0, -prof[0][1]))
    for a in range(n):
        b_ = (a + 1) % n; bm.faces.new((ct, top[0][a], top[0][b_])); bm.faces.new((cb, bot[0][b_], bot[0][a]))
        for i in range(len(top) - 1):
            bm.faces.new((top[i][a], top[i + 1][a], top[i + 1][b_], top[i][b_])); bm.faces.new((bot[i][a], bot[i][b_], bot[i + 1][b_], bot[i + 1][a]))
        bm.faces.new((top[-1][a], bot[-1][a], bot[-1][b_], top[-1][b_]))
    me = bpy.data.meshes.new("rbc"); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(M["rbc"]); return me
RBC = rbc_mesh()
def polyline(pts):
    P = np.array(pts); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return P, d
def at(P, d, s):
    s = s % d[-1]; k = np.searchsorted(d, s) ; k = min(max(k, 1), len(d) - 1); f = (s - d[k - 1]) / max(1e-9, d[k] - d[k - 1])
    return P[k - 1] + (P[k] - P[k - 1]) * f, (P[k] - P[k - 1]) / max(1e-9, d[k] - d[k - 1])
cells = []  # (物体, 道, 速さ mm/s, 位相)
rng = np.random.default_rng(5)
for c in S["caps"]:
    P, d = polyline(c["pts"])
    for k in range(4):
        ob = link(bpy.data.objects.new("rbc", RBC)); cells.append((ob, P, d, 0.35, k / 4 * d[-1] + rng.uniform(0, .02), False))
for v in S["vessels"]:
    if v["kind"] != "art" or v["r"] > 0.04: continue
    P, d = polyline(v["pts"])
    for k in range(10):
        ob = link(bpy.data.objects.new("rbc", RBC)); cells.append((ob, P, d, 0.9, rng.uniform(0, d[-1]), True))
# ---------- 光の通り道：ページと同じ決め方（gen_beams.py）で、吸われた所で止まり、光る輪になる ----------
BEAMS = json.load(open(os.environ.get("BEAMS", "beams_face.json"))); WLC = {"470": "B", "530": "G", "620": "R", "660": "R", "940": "I"}
CAUSE = {"hbo2": (1, .23, .19), "hb": (.61, .24, 1), "mel": (.69, .48, .24), "tis": (.54, .59, .65)}
SCALE = float(os.environ.get("BSCALE", "1"))
if "I" not in M:
    M["I"] = mat("I", (.65, .35, 1), 1, .5, 5, (.62, .35, 1)); M["Ig"] = mat("Ig", (.65, .35, 1), .22, .5, 1.3, (.62, .35, 1))
    if hasattr(M["Ig"], "surface_render_method"): M["Ig"].surface_render_method = 'BLENDED'
beams = []
for i, bm_ in enumerate(BEAMS):
    c = WLC[bm_["wl"]]; pts = bm_["pts"]
    ob = tube("photon", pts, 0.0035 * SCALE, M[c], cap=False); ob.data.bevel_resolution = 2
    ob2 = tube("photon_glow", pts, 0.009 * SCALE, M[c + "g"], cap=False)
    burst = None
    if bm_["outcome"] in CAUSE:
        bm2 = mat(f"burst{i}", CAUSE[bm_["outcome"]], 1, .5, 0, CAUSE[bm_["outcome"]])
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.016 * SCALE, location=tuple(pts[-1]), segments=20, ring_count=12); burst = bpy.context.active_object
        burst.data.materials.append(bm2); burst.hide_render = True
    beams.append((ob, ob2, burst, bm_["ph"], bm_["outcome"]))
# ---------- 光源とセンサー（模式） ----------
def dark(name, col=(.17, .19, .22), metal=.45): return mat(name, col, 1, .4, 0)
def aim(ob, target): ob.rotation_euler = (Vector(target) - ob.location).to_track_quat('Z', 'Y').to_euler()
SRC = json.load(open(os.environ.get("DEVICES", "devices_face.json")))
for d in SRC:
    if d["type"] == "lamp":
        bpy.ops.mesh.primitive_cylinder_add(radius=d["r"] * 1.2, depth=d["r"] * .45, location=d["pos"]); h = bpy.context.active_object; h.data.materials.append(dark("hous")); aim(h, d["aim"])
        bpy.ops.mesh.primitive_circle_add(radius=d["r"], fill_type='NGON', location=d["pos"]); f_ = bpy.context.active_object; aim(f_, d["aim"])
        bpy.ops.mesh.primitive_uv_sphere_add(radius=d["r"] * .55, location=d["pos"]); gs = bpy.context.active_object; gs.data.materials.append(mat("lampglow", (1, .97, .9), 1, .5, 18, (1, .96, .88)))
        f_.location = Vector(d["pos"]) + (Vector(d["aim"]) - Vector(d["pos"])).normalized() * d["r"] * .25; f_.data.materials.append(mat("lampface", (1, .97, .9), 1, .5, 25, (1, .96, .88)))
    elif d["type"] == "led":
        bpy.ops.mesh.primitive_cube_add(size=1, location=d["pos"]); l_ = bpy.context.active_object; l_.scale = d["size"]; l_.data.materials.append(mat("led" + d["name"], d["col"], 1, .4, 30, d["col"]))
    elif d["type"] == "box":
        bpy.ops.mesh.primitive_cube_add(size=1, location=d["pos"]); b_ = bpy.context.active_object; b_.scale = d["size"]; b_.data.materials.append(dark("box"))
        bpy.ops.object.modifier_add(type='BEVEL'); b_.modifiers[-1].width = min(d["size"]) * .15; b_.modifiers[-1].segments = 3
    elif d["type"] == "sensor":
        bpy.ops.mesh.primitive_cube_add(size=1, location=d["pos"]); p_ = bpy.context.active_object; p_.scale = d["size"]; p_.data.materials.append(mat("pd", (.08, .14, .32), 1, .08, 1.5, (.15, .3, .8), coat=1))
    elif d["type"] == "camera":
        bpy.ops.mesh.primitive_cube_add(size=1, location=d["pos"]); cb = bpy.context.active_object; cb.scale = (d["s"] * 1.3, d["s"], d["s"]); cb.data.materials.append(dark("cambody")); aim(cb, d["aim"])
        bpy.ops.object.modifier_add(type='BEVEL'); cb.modifiers[-1].width = d["s"] * .12; cb.modifiers[-1].segments = 3
        dirv = (Vector(d["aim"]) - Vector(d["pos"])).normalized()
        bpy.ops.mesh.primitive_cylinder_add(radius=d["s"] * .36, depth=d["s"] * .55, location=Vector(d["pos"]) + dirv * d["s"] * .75); ln = bpy.context.active_object; aim(ln, d["aim"]); ln.data.materials.append(dark("lens", (.05, .06, .08)))
        bpy.ops.mesh.primitive_circle_add(radius=d["s"] * .3, fill_type='NGON', location=Vector(d["pos"]) + dirv * d["s"] * 1.03); gl = bpy.context.active_object; aim(gl, d["aim"]); gl.data.materials.append(mat("glass", (.06, .1, .25), 1, .05, 1.2, (.1, .25, .8), coat=1))
# ---------- 照明とカメラ ----------
def light(name, kind, loc, energy, col, size=1.0):
    ld = bpy.data.lights.new(name, kind); ld.energy = energy; ld.color = col
    if kind == 'AREA': ld.size = size
    ob = link(bpy.data.objects.new(name, ld)); ob.location = loc; ob.rotation_euler = (Vector((0, 0, -0.8)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return ob
light("key", 'AREA', (-2.5, -3.0, 3.5), 60, (1, .95, .88), 3); light("rim", 'AREA', (2.8, 3.2, 1.5), 45, (.45, .65, 1), 3); light("fill", 'AREA', (3, -3, -1), 10, (1, .6, .5), 3)
cam = bpy.data.cameras.new("cam"); cam.lens = 50; cam.sensor_width = 36; cam.clip_start = 0.01; cam.clip_end = 100
cam.dof.use_dof = True; cam.dof.aperture_fstop = 4.0 if MODE != "hero" else 3.2
co = link(bpy.data.objects.new("cam", cam)); sc.camera = co
target = Vector((0.05, -0.15, -0.55)); co.location = (3.9, -5.4, 3.1); co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.focus_distance = (Vector((0.1, -0.4, -0.25)) - co.location).length
# ---------- 1コマずつ ----------
FPS = 24; T = NF / FPS
def set_frame(f):
    t = f / FPS
    for ob, P, d, v, ph, loop in cells:
        T_ = NF / FPS; vv = max(1, round(v * T_ / d[-1])) * d[-1] / T_   # 1周期でちょうど回りきる速さ（つなぎ目なしのループ）
        p, tg = at(P, d, ph + vv * t + 0.04 * math.sin(2 * math.pi * 1.25 * t))
        ob.location = tuple(p); ob.rotation_euler = Vector(tg).to_track_quat('Z', 'Y').to_euler()
    PER = float(os.environ.get("PER", "2.0"))   # 4 秒の動画で 2 周（つなぎ目なし）
    for ob, ob2, burst, ph, oc in beams:
        u = ((t / PER) + ph) % 1; head = min(1, u * 1.35); tail = max(0, head - 0.32)
        for o in (ob, ob2):
            o.data.bevel_factor_mapping_start = 'SPLINE'; o.data.bevel_factor_mapping_end = 'SPLINE'
            o.data.bevel_factor_start = tail; o.data.bevel_factor_end = max(head, tail + 1e-3)
        if burst is not None:
            a_ = u * 1.35 - 1; on = a_ > 0 and a_ < .45; burst.hide_render = not on
            if on:
                k = 1 - a_ / .45; sc_ = 1 + a_ * 2.5; burst.scale = (sc_, sc_, sc_)
                burst.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = float(os.environ.get("BURST", "2.5")) * k
    sc.frame_set(f)
if MODE in ("still", "hero", "test"):
    set_frame(NF if len(sys.argv) > 3 else 30); sc.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True)
else:
    import os; os.makedirs(OUT, exist_ok=True)
    start = int(sys.argv[4]) if len(sys.argv) > 4 else 0
    for f in range(start, NF):
        set_frame(f); sc.render.filepath = os.path.abspath(f"{OUT}/f{f:04d}.png"); bpy.ops.render.render(write_still=True); print("frame", f, flush=True)
