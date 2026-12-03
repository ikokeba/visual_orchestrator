#!/usr/bin/env python3
"""make_lowpoly.py — ワイヤーの見た目（点と線のポリゴン調）に使う、脳の外形の低ポリゴンの殻を作る（brain-bio）

  python3 scripts/make_lowpoly.py <3d-vh-m-allen-brain.glb> [--faces 900] [--out assets/lowpoly.json]

左右の大脳半球と、小脳＋脳幹の 3 つの殻。部位をボクセルで塗りつぶして外側の面を取り（マーチングキューブ）、なめらかにしてから大きく間引く。
座標は prep_brain.py と同じ（mm・脳の中心が原点・x は本人の左が +・y 上・z 前）。
"""
import argparse, json, os, numpy as np, trimesh, fast_simplification
from prep_brain import R
ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("--faces", type=int, default=900)
ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "lowpoly.json")); a = ap.parse_args()
sc = trimesh.load(a.src, force="scene"); parts = []
for node in sc.graph.nodes_geometry:
    T, g = sc.graph[node]; m = sc.geometry[g]; v = trimesh.transformations.transform_points(m.vertices, T) * 1000.0
    nm = node.replace("Allen_", ""); side = "" if nm.startswith("VH_M") else nm[-2:].strip("_"); base = nm if nm.startswith("VH_M") else nm[:-2]
    if base in R: parts.append((base, side, v, np.asarray(m.faces)))
allv = np.vstack([p[2] for p in parts]); c = (allv.min(0) + allv.max(0)) / 2
flip = -1.0 if np.mean([p[2][:, 0].mean() for p in parts if p[1] == "L"]) < 0 else 1.0
HIND = {"cerebellum", "midbrain", "pons", "medulla"}
def shell(sel, faces, pitch=2.0):
    vs, fs, o = [], [], 0
    for base, side, v, f in parts:
        if not sel(base, side): continue
        vs.append((v - c) * np.array([flip, 1, 1])); fs.append(f + o); o += len(v)
    m = trimesh.Trimesh(np.vstack(vs), np.vstack(fs), process=False)
    vox = m.voxelized(pitch).fill(); mc = vox.marching_cubes; mc.apply_transform(vox.transform)
    trimesh.smoothing.filter_taubin(mc, iterations=20)
    v2, f2 = fast_simplification.simplify(mc.vertices.astype(np.float32), mc.faces.astype(np.int64), target_reduction=1 - faces / len(mc.faces))
    out = trimesh.Trimesh(v2, f2, process=True); trimesh.repair.fix_normals(out)
    print(f"殻：{len(out.faces)} 面・{len(out.vertices)} 点"); return {"v": np.round(out.vertices, 1).flatten().tolist(), "f": out.faces.flatten().tolist()}
G = {b: g for b, (_, g) in R.items()}
res = {"L": shell(lambda b, s: s == "L" and G[b] not in HIND | {"white", "ventricle"} or s == "L" and G[b] == "white" and b == "white_matter_of_forebrain", a.faces),
       "R": shell(lambda b, s: s == "R" and G[b] not in HIND | {"white", "ventricle"} or s == "R" and G[b] == "white" and b == "white_matter_of_forebrain", a.faces),
       "H": shell(lambda b, s: G[b] in HIND, int(a.faces * .55))}
json.dump(res, open(a.out, "w"), separators=(",", ":")); print("書き出し：", a.out, os.path.getsize(a.out) // 1024, "KB")
