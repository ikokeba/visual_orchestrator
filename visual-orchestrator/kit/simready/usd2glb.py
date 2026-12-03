#!/usr/bin/env python3
"""usd2glb.py — USD（SimReady など）の形を、図に置ける軽い GLB に変える（visual-orchestrator の kit）。

  python3 usd2glb.py <root.usd> <out.glb> [--tris 60000] [--variant PhysX=disabled]

- 形（メッシュ）だけを取り出す。テクスチャは読まない。**色は抜く**：材質の色（定数・名前から推した色）の明るさだけを見て、3 段（暗い・中・明るい）に分ける。
  図に置くときは、その段に、置く先のスキルの材質（anatomy-bio の座席・枠の色、scene3d の灰色）を当てる。元の色は使わない。
- インスタンス・ペイロード・参照を展開し、置かれた位置のまま 1 つにまとめる。衝突用・案内用の形（purpose が proxy・guide）は入れない。
- 座標は、y が上・単位 m にそろえる（USD の upAxis と metersPerUnit から直す）。原点は、底面の中心（床に置ける）。
- 三角形の数を --tris まで減らす（図に置く部品は 2〜6 万で足りる。Artifact に埋め込むので軽くする）。
- 要るもの：pip install usd-core trimesh fast-simplification numpy
標準出力に、大きさ（m）・三角形の数・材質の色の数を JSON で出す。
"""
import sys, json, argparse
import numpy as np
ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("--tris", type=int, default=60000); ap.add_argument("--variant", action="append", default=[])
a = ap.parse_args()
from pxr import Usd, UsdGeom, UsdShade, Gf
import trimesh
st = Usd.Stage.Open(a.src)
if not st: sys.exit("USD を開けない：" + a.src)
root = st.GetDefaultPrim() if st.GetDefaultPrim() else st.GetPseudoRoot()
for v in a.variant:
    k, _, val = v.partition("=")
    for p in Usd.PrimRange(root):
        if p.GetVariantSets().HasVariantSet(k): p.GetVariantSets().GetVariantSet(k).SetVariantSelection(val)
up = UsdGeom.GetStageUpAxis(st); mpu = UsdGeom.GetStageMetersPerUnit(st) or 1.0
xc = UsdGeom.XformCache(Usd.TimeCode.Default())
def color_of(prim):
    """材質の単色を返す。テクスチャで色を付けている材質は、定数が既定値のままなので、材質とテクスチャの名前から色を推す。"""
    try:
        m = UsdShade.MaterialBindingAPI(prim).ComputeBoundMaterial()[0]
        if m:
            const = None; names = [str(m.GetPath().name)]; tex = False
            for sh in Usd.PrimRange(m.GetPrim()):
                s = UsdShade.Shader(sh)
                if not s: continue
                for i in s.GetInputs():
                    v = i.Get(); nm = i.GetBaseName()
                    if "texture" in nm.lower() and v is not None and str(getattr(v, "path", v)):
                        if nm.lower().startswith(("diffuse", "albedo", "base")): tex = True; names.append(str(getattr(v, "path", v)).split("/")[-1])
                    elif const is None and nm in ("diffuse_color_constant", "diffuseColor", "base_color", "albedo_constant_color") and v is not None and hasattr(v, "__len__") and len(v) >= 3 and not i.HasConnectedSource(): const = (float(v[0]), float(v[1]), float(v[2]))
            return (None if tex else const), " ".join(names)
    except Exception: pass
    dc = UsdGeom.Gprim(prim).GetDisplayColorAttr().Get()
    if dc is not None and len(dc): return (float(dc[0][0]), float(dc[0][1]), float(dc[0][2])), "displayColor"
    return None, "none"
groups = {}   # 色ごとに頂点と面を集める
NAMED = {"black": (.11, .11, .12), "white": (.9, .9, .9), "red": (.7, .16, .16), "blue": (.2, .35, .65), "green": (.2, .5, .3), "yellow": (.85, .7, .15), "orange": (.85, .45, .12), "beige": (.8, .74, .62), "brown": (.4, .28, .2), "grey": (.5, .5, .52), "gray": (.5, .5, .52), "metal": (.62, .64, .67), "steel": (.6, .62, .66), "chrome": (.75, .76, .78), "wood": (.6, .44, .28), "glass": (.75, .85, .9), "rubber": (.12, .12, .13), "red": (.7, .16, .16), "blue": (.2, .35, .65), "green": (.2, .5, .3), "yellow": (.85, .7, .15), "grey": (.5, .5, .52), "gray": (.5, .5, .52), "leather": (.2, .17, .15), "fabric": (.42, .42, .45), "plastic": (.55, .56, .58)}
for p in Usd.PrimRange(root, Usd.TraverseInstanceProxies()):
    if not p.IsA(UsdGeom.Mesh): continue
    img = UsdGeom.Imageable(p)
    if img.ComputePurpose() in ("proxy", "guide") or img.ComputeVisibility() == "invisible": continue
    m = UsdGeom.Mesh(p); pts = m.GetPointsAttr().Get(); cnt = m.GetFaceVertexCountsAttr().Get(); idx = m.GetFaceVertexIndicesAttr().Get()
    if pts is None or cnt is None or not len(pts): continue
    M = np.array(xc.GetLocalToWorldTransform(p)); V = np.c_[np.array(pts, dtype=np.float64), np.ones(len(pts))] @ M; V = V[:, :3] * mpu
    if up == "Z": V = np.c_[V[:, 0], V[:, 2], -V[:, 1]]
    cnt = np.array(cnt); idx = np.array(idx); F = []; src = []; o = 0   # src：三角形のもとの面の番号（材質が面ごとに違うとき用）
    if (cnt == 3).all(): F = idx.reshape(-1, 3); src = np.arange(len(F))
    else:
        for fi, c in enumerate(cnt):
            for k in range(1, c - 1): F.append((idx[o], idx[o + k], idx[o + k + 1])); src.append(fi)
            o += c
        F = np.array(F); src = np.array(src)
    if not len(F): continue
    def put(prim, faces):
        col, name = color_of(prim)
        if col is None:
            low = name.lower(); col = next((v for k, v in NAMED.items() if k in low), (.55, .56, .58))
        lum = 0.2126 * col[0] + 0.7152 * col[1] + 0.0722 * col[2]; tone = 0.2 if lum < 0.18 else 0.5 if lum < 0.5 else 0.8   # 明るさの段（色は抜く）
        key = (tone, tone, tone); g = groups.setdefault(key, {"v": [], "f": [], "n": 0})
        g["f"].append(faces + g["n"]); g["v"].append(V); g["n"] += len(V)
    subs = UsdShade.MaterialBindingAPI(p).GetMaterialBindSubsets(); done = np.zeros(len(F), bool)
    for sb in subs:   # 面ごとに材質が分かれている形は、材質ごとに分ける
        ii = sb.GetIndicesAttr().Get()
        if ii is None or not len(ii): continue
        sel = np.isin(src, np.array(ii)) & ~done
        if sel.any(): put(sb.GetPrim(), F[sel]); done |= sel
    if (~done).any(): put(p, F[~done])
if not groups: sys.exit("形（メッシュ）が見つからない")
total = sum(sum(len(f) for f in g["f"]) for g in groups.values()); meshes = []
for key, g in groups.items():
    V = np.vstack(g["v"]); F = np.vstack(g["f"]); tm = trimesh.Trimesh(V, F, process=False); tm.remove_unreferenced_vertices(); tm.merge_vertices()
    want = max(200, int(a.tris * len(F) / total))
    if len(tm.faces) > want * 1.15:
        try:
            import fast_simplification
            # 穴を空けないように、ゆるめ（agg=5）で 1 回だけ減らす。目標まで減らなくてもよい（形を優先する）
            v2, f2 = fast_simplification.simplify(np.asarray(tm.vertices, dtype=np.float32), np.asarray(tm.faces), target_count=want, agg=5); tm = trimesh.Trimesh(v2, f2, process=False)
        except Exception as e: print("減らせなかった：", e, file=sys.stderr)
    tm.remove_unreferenced_vertices(); _ = tm.vertex_normals   # 法線を付けて、面の継ぎ目が目立たないようにする
    tm.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=[*key, 1.0], roughnessFactor=0.65, metallicFactor=0.05)); meshes.append(tm)
allv = np.vstack([m.vertices for m in meshes]); lo, hi = allv.min(0), allv.max(0); off = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])
sc = trimesh.Scene()
for i, m in enumerate(meshes): m.apply_translation(-off); sc.add_geometry(m, node_name=f"part{i}")
open(a.out, "wb").write(trimesh.exchange.gltf.export_glb(sc))
import os
# 背の高い部分（背もたれ・支柱など）がどちら側にあるか。正面の向きを決める手がかり（座席なら、背もたれの反対が正面）
top = allv[allv[:, 1] > lo[1] + (hi[1] - lo[1]) * 0.85] - np.array([(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2]); tall = ""
if len(top):
    mx, mz = top[:, 0].mean(), top[:, 2].mean(); ex = max(abs(mx) / ((hi[0] - lo[0]) / 2 + 1e-9), abs(mz) / ((hi[2] - lo[2]) / 2 + 1e-9))
    if ex > 0.35: tall = ("+x" if mx > 0 else "-x") if abs(mx) / (hi[0] - lo[0]) > abs(mz) / (hi[2] - lo[2]) else ("+z" if mz > 0 else "-z")
print(json.dumps({"tall_side": tall, "size_m": [round(float(x), 4) for x in (hi - lo)], "tris_src": int(total), "tris": int(sum(len(m.faces) for m in meshes)), "tones": len(meshes), "bytes": os.path.getsize(a.out), "up_src": up, "meters_per_unit": mpu}))
