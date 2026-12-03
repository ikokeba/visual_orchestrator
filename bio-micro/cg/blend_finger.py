"""指先の SpO2 の場面（指の輪切り・骨・指の動脈・爪・クリップの LED と受光部）を Blender で組み、Cycles で描く。
光子の線はページと同じ決め方（gen_beams.py → beams_finger.json）。単位 mm、z 上（爪の側）、y が指の軸。
使い方：python3 blend_finger.py test|still|hero out.png [frame]  /  anim outdir 96"""
import bpy, bmesh, json, sys, math, os, numpy as np
from mathutils import Vector, Matrix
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

P = json.load(open(os.environ.get("PARAMS", "../scripts/params.json")))["finger"]; R = P["R"]; Ri = R - P["epi"]; Rd = R - P["epi"] - P["derm"]; bx, bz, br = P["bone"]
Y0, Y1 = -4.0, 12.0   # 指の範囲（y）。手前の切り口は y = −4
M = {"skin": mat("skin", (.80, .55, .40), .16, .35, .05), "skin2": mat("skin2", (.8, .55, .4), .05, .4, 0), "derm": mat("derm", (.95, .5, .48), .07, .5, .05),
     "bone": mat("bone", (.93, .88, .76), .14, .45, .05), "art": mat("art", (0.75, 0.05, 0.07), 1, .25, .45, (0.9, 0.1, 0.1), sss=.3, coat=.6),
     "vein": mat("vein", (0.10, 0.20, 0.62), 1, .3, .3, (0.15, 0.3, 0.9), sss=.3, coat=.6), "rbc": mat("rbc", (0.80, 0.04, 0.05), 1, .3, .5, (1, .12, .1), sss=.4, coat=.4),
     "nail": mat("nail", (.95, .9, .87), .35, .12, 0, coat=1), "cap": mat("capd", (.85, .12, .12), 1, .4, 1.2, (1, .2, .15)),
     "cutE": mat("cutE", (.80, .58, .38), .75, .5, .2), "cutD": mat("cutD", (.92, .58, .52), .38, .5, .15), "cutS": mat("cutS", (.95, .82, .45), .12, .5, .1), "cutB": mat("cutB", (.95, .91, .82), .4, .5, .1),
     "R": mat("R", (1, .2, .12), 1, .5, 5, (1, .22, .12)), "Rg": mat("Rg", (1, .2, .12), .22, .5, 1.2, (1, .22, .12)), "G": mat("G", (.2, 1, .35), 1, .5, 3.5), "Gg": mat("Gg", (.2, 1, .35), .2, .5, .9),
     "B": mat("B", (.15, .35, 1), 1, .5, 4), "Bg": mat("Bg", (.2, .4, 1), .2, .5, 1)}
for k in ("skin", "skin2", "derm", "bone", "nail", "cutE", "cutD", "cutS", "cutB", "Rg", "Gg", "Bg"):
    if hasattr(M[k], "surface_render_method"): M[k].surface_render_method = 'BLENDED'
def link(ob): sc.collection.objects.link(ob); return ob
def tube(name, pts, r, m, res=8, cap=True):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = cap
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    ob = bpy.data.objects.new(name, cu); cu.materials.append(m); return link(ob)
def cyl(r, m, x=0, z=0, sx=1, sz=1):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=Y1 - Y0, location=(x, (Y0 + Y1) / 2, z), rotation=(math.pi / 2, 0, 0), vertices=96, end_fill_type='NOTHING')
    o = bpy.context.active_object; o.data.materials.append(m); o.scale = (sx, sz, 1)   # 局所 x は世界の x、局所 y は世界の z
    for p in o.data.polygons: p.use_smooth = True
    return o
def disc(r0, r1, m, x=0, z=0, sx=1, sz=1, dy=0):
    bm = bmesh.new(); n = 128
    if r0 > 0:
        outer = [bm.verts.new((x + r1 * sx * math.cos(2 * math.pi * k / n), Y0 - dy, z + r1 * sz * math.sin(2 * math.pi * k / n))) for k in range(n)]
        inner = [bm.verts.new((x + r0 * sx * math.cos(2 * math.pi * k / n), Y0 - dy, z + r0 * sz * math.sin(2 * math.pi * k / n))) for k in range(n)]
        for k in range(n): bm.faces.new((outer[k], outer[(k + 1) % n], inner[(k + 1) % n], inner[k]))
    else:
        ring = [bm.verts.new((x + r1 * sx * math.cos(2 * math.pi * k / n), Y0 - dy, z + r1 * sz * math.sin(2 * math.pi * k / n))) for k in range(n)]; bm.faces.new(ring)
    me = bpy.data.meshes.new("disc"); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new("disc", me)); me.materials.append(m); return o
cyl(R, M["skin"]); cyl(Ri, M["skin2"]); cyl(Rd, M["derm"]); cyl(br, M["bone"], bx, bz, 1.12, .82)
disc(Ri, R, M["cutE"], dy=.003); disc(Rd, Ri, M["cutD"], dy=.002); disc(0, Rd, M["cutS"], dy=.001); disc(0, br, M["cutB"], bx, bz, 1.12, .82, dy=.004)
rng = np.random.default_rng(3)
for i in range(260):   # 真皮の毛細血管（点）
    a = rng.uniform(0, 2 * math.pi); r = rng.uniform(Rd + .15, Ri - .15); y = rng.uniform(Y0 + .2, Y1)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.07, location=(r * math.cos(a), y, r * math.sin(a)), segments=8, ring_count=5); bpy.context.active_object.data.materials.append(M["cap"])
arts = []; cells = []
RBC_R = .17
for ax, az in P["arteries"]:
    bpy.ops.mesh.primitive_cylinder_add(radius=P["art_r"], depth=Y1 - Y0, location=(ax, (Y0 + Y1) / 2, az), rotation=(math.pi / 2, 0, 0), vertices=48); a = bpy.context.active_object; a.data.materials.append(M["art"]); arts.append(a)
    for p in a.data.polygons: p.use_smooth = True
    bpy.ops.mesh.primitive_cylinder_add(radius=P["art_r"] * .8, depth=Y1 - Y0, location=(ax + (-.6 if ax < 0 else .6), (Y0 + Y1) / 2, az - .3), rotation=(math.pi / 2, 0, 0), vertices=40)
    v = bpy.context.active_object; v.data.materials.append(M["vein"]); [setattr(p, "use_smooth", True) for p in v.data.polygons]
    for k in range(12):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=RBC_R, location=(0, 0, 0), segments=16, ring_count=8); c = bpy.context.active_object; c.scale = (1, .35, 1); c.data.materials.append(M["rbc"])
        cells.append((c, ax + rng.uniform(-.25, .25), az + rng.uniform(-.25, .25), rng.uniform(0, 1)))
# 爪（背側の浅い板）
bpy.ops.mesh.primitive_cylinder_add(radius=R + .35, depth=(Y1 - Y0) * .8, location=(0, (Y0 + Y1) / 2 + 1.5, 0), rotation=(math.pi / 2, 0, 0), vertices=96, end_fill_type='NOTHING')
nl = bpy.context.active_object; me = nl.data
bm = bmesh.new(); bm.from_mesh(me)   # 回す前の局所 y が世界の z（爪の側）
for v in [v for v in bm.verts if v.co.y < (R + .35) * math.cos(math.pi * .28)]: bm.verts.remove(v)
bm.to_mesh(me); bm.free(); me.materials.append(M["nail"])
for p in me.polygons: p.use_smooth = True
# クリップ、LED、受光部、光の線、光った輪
DEV = [{"type": "box", "pos": [0, -.5 + 4, R + .35 + 1.5], "size": [7, 7, 2.2]}, {"type": "box", "pos": [0, -.5 + 4, -R - .2 - 1.1], "size": [7, 7, 2.2]},
       {"type": "led", "name": "r", "pos": [-1.0, 0, R + .55], "size": [1.1, 1.1, .4], "col": (1, .23, .16)}, {"type": "led", "name": "i", "pos": [1.0, 0, R + .55], "size": [1.1, 1.1, .4], "col": (.64, .36, 1)},
       {"type": "sensor", "pos": [0, 0, -R - .1], "size": [3, 3, .3]}]
json.dump(DEV, open("devices_finger.json", "w"))
os.environ.setdefault("DEVICES", "devices_finger.json"); os.environ.setdefault("BEAMS", "beams_finger.json"); os.environ.setdefault("BSCALE", "25"); os.environ.setdefault("PER", "2.0")
M["I"] = mat("I", (.65, .35, 1), 1, .5, 5, (.62, .35, 1)); M["Ig"] = mat("Ig", (.65, .35, 1), .22, .5, 1.3, (.62, .35, 1))
if hasattr(M["Ig"], "surface_render_method"): M["Ig"].surface_render_method = 'BLENDED'
# ---------- 光の通り道：ページと同じ決め方（gen_beams.py）で、吸われた所で止まり、光る輪になる ----------
BEAMS = json.load(open(os.environ.get("BEAMS", "beams_face.json"))); WLC = {"470": "B", "530": "G", "620": "R", "660": "R", "940": "I"}
CAUSE = {"hbo2": (1, .23, .19), "hb": (.61, .24, 1), "mel": (.69, .48, .24), "tis": (.54, .59, .65)}
SCALE = float(os.environ.get("BSCALE", "1"))
if False:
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
light("key", 'AREA', (-40, -45, 55), 9000, (1, .95, .88), 40); light("rim", 'AREA', (42, 45, 20), 7000, (.45, .65, 1), 40); light("fill", 'AREA', (40, -40, -15), 1500, (1, .6, .5), 40)
cam = bpy.data.cameras.new("cam"); cam.lens = 55; cam.sensor_width = 36; cam.clip_start = 0.01; cam.clip_end = 100
cam.dof.use_dof = True; cam.dof.aperture_fstop = 4.0 if MODE != "hero" else 3.2
co = link(bpy.data.objects.new("cam", cam)); sc.camera = co
target = Vector((0, 3.5, -1.0)); co.location = (34, -62, 9); co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.focus_distance = (Vector((0, 0, 0)) - co.location).length; cam.dof.aperture_fstop = 1.6; cam.clip_end = 1000
# ---------- 1コマずつ ----------
FPS = 24; T = NF / FPS
def set_frame(f):
    t = f / FPS
    L_ = Y1 - Y0; T_ = NF / FPS; vv = round(6 * T_ / L_) * L_ / T_; pl = .5 + .5 * math.sin(2 * math.pi * 1.25 * t) ** 8   # 赤血球：指先へ流れる（周期に合う速さ）
    for c, x, z, ph in cells: c.location = (x, Y0 + ((ph * L_ + vv * t) % L_), z)
    for a in arts: a.scale = (1 + .15 * pl, 1 + .15 * pl, 1)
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
