"""可動式マネキン：皮膚を部品ごとに1本の骨へ固定し、関節を球で覆う。血管と心臓は隣り合う骨だけでなめらかに曲げる。
座標：BodyParts3D の mm（z 上、-y 前）→ Blender の m（z 上、-y 前）。glTF では y 上・+z 前になる。
入力：joints_mm.json、meshes.npz（skinV0・skinV＝股をならした形）、skinseg.npy、tau.npz、tau_meta.json
"""
import bpy, bmesh, numpy as np, json, sys
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
out = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
J = {k: np.array(v) / 1000 for k, v in json.load(open("joints_mm.json")).items()}
M = np.load("meshes.npz"); T = np.load("tau.npz"); TM = json.load(open("tau_meta.json"))
SEGV = np.load("skinseg.npy")


def mk(name, V, F, attrs=None, scale=1000):
    me = bpy.data.meshes.new(name); me.from_pydata((V / scale).tolist(), [], F.tolist()); me.update()
    for an, vals in (attrs or {}).items():
        a = me.attributes.new(name=an, type='FLOAT', domain='POINT'); a.data.foreach_set("value", np.asarray(vals, np.float32))
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob


def segd(P, a, b):
    a = np.asarray(a); b = np.asarray(b); ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)


# ---------- 皮膚：部品をまたぐ面を切る ----------
MQ = np.load("mannequin.npz")  # mannequin.py が作るマネキンの形
skin = mk("skin", MQ["V"], MQ["F"])
# ---------- 血管と心臓 ----------
parts = TM["parts"]; rad = np.zeros(len(T["P"]), np.float32)
for p in parts: rad[p["v0"]:p["v0"] + p["n"]] = p["r"]
tau = np.nan_to_num(T["tau"], posinf=999).astype(np.float32)
art = mk("arteries", T["P"], T["F"], {"_tau": tau, "_rad": rad})
vein = mk("veins", M["veinV"], M["veinF"])
heart = mk("heart", M["heartV"], M["heartF"])

# ---------- 骨組み ----------
arm = bpy.data.armatures.new("rig"); ao = bpy.data.objects.new("rig", arm); bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); eb = arm.edit_bones
def bone(n, h, t, par=None, conn=False):
    b = eb.new(n); b.head = tuple(h); b.tail = tuple(t)
    if par: b.parent = eb[par]; b.use_connect = conn
P = J
bone("hips", P["pelvis"], P["lumbar"]); bone("spine", P["lumbar"], P["thorax"], "hips", True); bone("chest", P["thorax"], P["neck"], "spine", True)
bone("neck", P["neck"], P["head"], "chest", True); bone("head", P["head"], P["crown"], "neck", True)
for s in "RL":
    bone("clavicle." + s, P["clav." + s], P["shoulder." + s], "chest"); bone("upper_arm." + s, P["shoulder." + s], P["elbow." + s], "clavicle." + s, True)
    bone("forearm." + s, P["elbow." + s], P["wrist." + s], "upper_arm." + s, True); bone("hand." + s, P["wrist." + s], P["mcp." + s], "forearm." + s, True)
    bone("finger." + s, P["mcp." + s], P["tip." + s], "hand." + s, True)
    bone("thigh." + s, P["hip." + s], P["knee." + s], "hips"); bone("shin." + s, P["knee." + s], P["ankle." + s], "thigh." + s, True)
    bone("foot." + s, P["ankle." + s], P["ankle." + s] + np.array([0, -0.14, -0.04]), "shin." + s, True)
for b in eb: b.roll = 0
bpy.ops.object.mode_set(mode='OBJECT')
BONES = [b.name for b in arm.bones]

# ---------- 関節の球（大きさ＝その関節での体の太さ）----------
SV0 = M["skinV0"] / 1000
JOINTS = []  # (名前, 中心, 子の部品, 付ける骨)
for s in "RL":
    JOINTS += [("shoulder." + s, P["shoulder." + s], "upper_arm." + s, "chest", P["elbow." + s]), ("elbow." + s, P["elbow." + s], "forearm." + s, "upper_arm." + s, P["wrist." + s]),
               ("wrist." + s, P["wrist." + s], "hand." + s, "forearm." + s, P["mcp." + s]),
               ("knee." + s, P["knee." + s], "shin." + s, "thigh." + s, P["ankle." + s]), ("ankle." + s, P["ankle." + s], "foot." + s, "shin." + s, P["ankle." + s] + np.array([0, -0.14, -0.04]))]
BV = []; BF = []; BW = []; o = 0; RADII = {}
for name, c, child, bn, far in JOINTS:
    m = SEGV == child; Q = SV0[m]; u = (far - c) / np.linalg.norm(far - c)
    t = (Q - c) @ u; near = Q[(t > -0.01) & (t < 0.04)]
    rr = np.linalg.norm((near - c) - np.outer((near - c) @ u, u), axis=1) if len(near) else np.array([0.04])
    r = float(np.clip(np.median(rr) * 1.02, 0.022, 0.09)); RADII[name] = r
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=r)
    v = np.array([x.co[:] for x in bm.verts]) + c; f = np.array([[x.index for x in fc.verts] for fc in bm.faces], dtype=object); bm.free()
    BV.append(v); BF += [list(np.array(ff) + o) for ff in f]; BW += [bn] * len(v); o += len(v)
me = bpy.data.meshes.new("joints"); me.from_pydata(np.vstack(BV).tolist(), [], [list(map(int, f)) for f in BF]); me.update()
for p in me.polygons: p.use_smooth = True
balls = bpy.data.objects.new("joints", me); bpy.context.scene.collection.objects.link(balls)
print("joint radii (mm):", {k: round(v * 1000) for k, v in RADII.items()})

# ---------- 重み ----------
def setw(ob, names_per_vertex_weights):
    for b in BONES: ob.vertex_groups.new(name=b)
    for i, ws in enumerate(names_per_vertex_weights):
        for bn, w in ws: ob.vertex_groups[bn].add([i], float(w), 'REPLACE')
# 皮膚：部品の骨に 100 %
zn0, zn1 = J["neck"][2] - 0.03, J["neck"][2] + 0.03  # 首の付け根で胴と首をなめらかに
HB = {s_: (J[f"hip.{s_}"], J[f"knee.{s_}"]) for s_ in "RL"}
def skin_w(b, z, p):
    if b.startswith("thigh."):  # 太ももの付け根は骨盤となめらかにつなぐ（座るとお尻の丸みになる）
        a, k = HB[b[-1]]; L = np.linalg.norm(k - a); t = ((p - a) @ (k - a)) / L / L
        f = np.clip((t - 0.0) / 0.32, 0, 1); f = f * f * (3 - 2 * f)
        return [(b, 1.0)] if f >= 0.999 else [("hips", 1 - f), (b, f)]
    if b != "hips" or z < zn0: return [(b, 1.0)]
    if z > zn1: return [("neck", 1.0)]
    f = (z - zn0) / (zn1 - zn0); f = f * f * (3 - 2 * f); return [("hips", 1 - f), ("neck", f)]
setw(skin, [skin_w(b, p[2], p) for b, p in zip(MQ["B"], MQ["V"] / 1000)])
setw(balls, [[(b_, 1.0)] for b_ in BW])
# 血管と心臓：最寄りの皮膚の部品の骨と、その隣の骨だけで距離の重み（2本まで）をなだらかに
SEG = {"hips": ("pelvis", "lumbar"), "spine": ("lumbar", "thorax"), "chest": ("thorax", "neck"), "neck": ("neck", "head"), "head": ("head", "crown")}
for s in "RL":
    SEG.update({f"upper_arm.{s}": (f"shoulder.{s}", f"elbow.{s}"), f"forearm.{s}": (f"elbow.{s}", f"wrist.{s}"), f"hand.{s}": (f"wrist.{s}", f"tip.{s}"),
                f"thigh.{s}": (f"hip.{s}", f"knee.{s}"), f"shin.{s}": (f"knee.{s}", f"ankle.{s}")})
ADJ = {"hips": ["hips", "spine", "chest", "thigh.R", "thigh.L"], "head": ["head", "neck", "chest"]}
for s in "RL":
    ADJ.update({f"upper_arm.{s}": [f"upper_arm.{s}", "chest", f"forearm.{s}"], f"forearm.{s}": [f"forearm.{s}", f"upper_arm.{s}", f"hand.{s}"], f"hand.{s}": [f"hand.{s}", f"forearm.{s}"],
                f"thigh.{s}": [f"thigh.{s}", "hips", f"shin.{s}"], f"shin.{s}": [f"shin.{s}", f"thigh.{s}"], f"foot.{s}": [f"shin.{s}"]})
NAMES = list(SEG.keys()); KT = cKDTree(SV0)
def smooth(ob, W, iters=4):
    E = np.array([e.vertices[:] for e in ob.data.edges]); n = len(W)
    A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
    for _ in range(iters): W = (A @ W + W) / (deg + 1)[:, None]
    out = []
    for i in range(n):
        top = np.argsort(-W[i])[:3]; ww = W[i, top] / W[i, top].sum(); out.append([(NAMES[k], x) for k, x in zip(top, ww) if x > 0.01])
    return out
# 手足に入るのは、その骨の線から一定の距離（mm）以内の血管だけ。ほかは胴。
LIM = {"upper_arm": 0.065, "forearm": 0.06, "hand": 0.08, "thigh": 0.10, "shin": 0.075}
TORSO = ["hips", "spine", "chest", "neck", "head"]
from scipy.sparse.csgraph import connected_components
for ob in (art, vein, heart):
    V = np.array([v.co[:] for v in ob.data.vertices]); n = len(V)
    D = np.stack([segd(V, J[a], J[b]) for k, (a, b) in SEG.items()], 1)
    lab = np.array([TORSO[np.argmin([D[:, NAMES.index(t)][i] for t in TORSO])] for i in range(n)], dtype=object)
    Dm = D.copy()
    for j, k in enumerate(NAMES):
        base = k.split(".")[0]; Dm[:, j] = np.where(D[:, j] < LIM.get(base, -1), D[:, j], 9)
    has = Dm.min(1) < 9; lab[has] = np.array(NAMES, dtype=object)[Dm.argmin(1)[has]]
    # 前腕・手・すね・足は、最寄りの皮膚の部品で決める（はっきり分かれているので）
    _, nn = KT.query(V); sk = SEGV[nn]
    for i in range(n):
        base = sk[i].split(".")[0]
        if base in ("forearm", "hand", "shin"): lab[i] = sk[i]
        elif base == "foot": lab[i] = "shin." + sk[i].split(".")[1]
    # 足先は すね の骨へ
    for s_ in "RL":
        m = (V[:, 2] < J[f"ankle.{s_}"][2] + 0.03) & (np.sign(V[:, 0]) == (-1 if s_ == "R" else 1)); lab[m] = f"shin.{s_}"
    E = np.array([e.vertices[:] for e in ob.data.edges])
    TB = []  # 太ももの付け根の血管も、皮膚と同じ割合で骨盤とつなぐ
    for i in range(n):
        if str(lab[i]).startswith("thigh."):
            a, k = HB[lab[i][-1]]; L = np.linalg.norm(k - a); t = ((V[i] - a) @ (k - a)) / L / L
            f = np.clip(t / 0.32, 0, 1); TB.append((i, f * f * (3 - 2 * f)))
    A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr()
    nc, comp = connected_components(A, directed=False)
    W = np.zeros((n, len(NAMES)))
    for i in range(n): W[i, NAMES.index(lab[i])] = 1
    # 部品のほとんどが同じ骨なら、部品ごと1本の骨へ（細い枝が引っぱられないように）
    for c in range(nc):
        idx = np.where(comp == c)[0]; cnt = W[idx].sum(0)
        if cnt.max() >= 0.85 * len(idx): W[idx] = 0; W[idx, cnt.argmax()] = 1
    setw(ob, smooth(ob, W, iters=6))
for ob in (skin, balls, art, vein, heart):
    ob.parent = ao; am = ob.modifiers.new("arm", "ARMATURE"); am.object = ao
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_skins=True, export_attributes=True, export_materials='NONE',
                          export_yup=True, export_animations=False, export_apply=False, export_normals=False, export_tangents=False)
bpy.ops.wm.save_as_mainfile(filepath="rig.blend")
json.dump({k: round(v, 4) for k, v in RADII.items()}, open("joint_radii.json", "w"))
print("bones", BONES)
