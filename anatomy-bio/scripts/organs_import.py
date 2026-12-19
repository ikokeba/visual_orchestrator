#!/usr/bin/env python3
"""organs_import.py — 臓器の 3D（HuBMAP の HRA 3D 参照臓器 v1.2、CC BY 4.0）を、このスキルの人体（assets/body.glb）の座標に合わせて
軽くし、assets/organs/ に 1 臓器 1 GLB と台帳（organs.json）を書く。

  # HRA の公開リポジトリから、使う GLB だけを取る（git の部分取得。LFS は使っていない）
  git clone --depth 1 --filter=blob:none --sparse https://github.com/hubmapconsortium/ccf-releases
  cd ccf-releases && git sparse-checkout set --no-cone 'v1.2/models/VH_M_*.glb' 'v1.2/models/SBU_M_*.glb' 'v1.2/models/Allen_M_Brain.glb'
  python3 scripts/organs_import.py --src ccf-releases/v1.2/models [--only kidney_L,pancreas] [--out assets/organs]

位置合わせ：HRA の男性（VH_M）の臓器は、すべて同じ体の座標（m、y が上、+x が体の左、+z が前）にある。
人体の body.glb も同じ向きなので、HRA の心臓の外接箱の中心を body.glb の心臓に合わせ、倍率 0.95 で縮める
（体の前後の厚みに収めるため。0.95 で、腹の前・背中からのはみ出しは最大 3 mm）。倍率と移動は organs.json に残す。

許可の関所：visual-orchestrator の kit/simready（7-6）と同じ決まり。公開してよいのは CC BY 4.0・Apache-2.0・BSD-3-Clause だけ。
CC BY 4.0 は作者と題名が無いと止める。継承（SA）・非営利（NC）・改変禁止（ND）・CC0 は取り込まない。

必要なもの：trimesh と fast-simplification（pip install trimesh fast-simplification）。
"""
import argparse, json, os, sys
import numpy as np

H = os.path.dirname(os.path.abspath(__file__)); SKILL = os.path.dirname(H)
OK = {"cc-by-4.0": ("CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/")}
HRA = {
    "title": "HuBMAP CCF 3D Reference Object Library v1.2",
    "author": "Browne K, Schlehlein H, Herr II BW, Quardokus E, Bueckle A, Börner K（3D の制作：Kristen Browne、NIAID 3D Printing and Biovisualization）",
    "source": "https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html",
    "license": "cc-by-4.0",
}
BRAIN = dict(HRA, author="Allen Human Reference Atlas – 3D（2020）。GLB への変換：Jim Gee（University of Pennsylvania）。HuBMAP CCF 3D Reference Object Library v1.2 に収録")
COLON = dict(HRA, author="Arie Kaufman（Stony Brook University）。HuBMAP CCF 3D Reference Object Library v1.2 に収録")
# id・日本語名・HRA のファイル・付ける骨（姿勢に付いてくる）・面の数の目安・既定の色・出典
CATALOG = [
    ("brain", "脳", "Allen_M_Brain.glb", "head", 16000, "#d9a7b0", BRAIN),
    ("eye_L", "目（左）", "VH_M_Eye_L.glb", "head", 1500, "#e9edf2", HRA),
    ("eye_R", "目（右）", "VH_M_Eye_R.glb", "head", 1500, "#e9edf2", HRA),
    ("lungs", "肺", "VH_M_Lung.glb", "chest", 16000, "#9ec3e0", HRA),
    ("liver", "肝臓", "VH_M_Liver.glb", "spine", 8000, "#8b4a32", HRA),
    ("pancreas", "膵臓", "VH_M_Pancreas.glb", "spine", 5000, "#e0a040", HRA),
    ("spleen", "脾臓", "VH_M_Spleen.glb", "spine", 3000, "#7b4f9d", HRA),
    ("kidney_L", "腎臓（左）", "VH_M_Kidney_L.glb", "spine", 7000, "#a8323e", HRA),
    ("kidney_R", "腎臓（右）", "VH_M_Kidney_R.glb", "spine", 7000, "#a8323e", HRA),
    ("small_intestine", "小腸", "VH_M_Small_Intestine.glb", "hips", 9000, "#d9a77a", HRA),
    ("large_intestine", "大腸", "SBU_M_Intestine_Large.glb", "hips", 8000, "#b48a5e", COLON),
    ("bladder", "膀胱", "VH_M_Urinary_Bladder.glb", "hips", 2500, "#e1c14b", HRA),
]
# 人体（body.glb）にもともとある臓器。台帳に名前だけ置き、球などで代わりに描かないための検査に使う
BUILTIN = {"heart": ("心臓", "body.glb の heart（BodyParts3D 4.0）")}


def gate(src):
    lic = src["license"]
    if lic not in OK: sys.exit(f"許可「{lic}」は取り込めない（公開してよいのは CC BY 4.0 など。SA・NC・ND・CC0 は使わない）")
    if not (src.get("author") and src.get("title")): sys.exit("CC BY 4.0 の素材は、出典の文に作者と題名が要る")


def world_meshes(path):
    import trimesh
    sc = trimesh.load(path, force="scene"); out = []
    for node in sc.graph.nodes_geometry:
        T, gname = sc.graph[node]; g = sc.geometry[gname]
        if not hasattr(g, "faces") or len(g.faces) == 0: continue
        g = g.copy(); g.apply_transform(T); out.append((str(node), g))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, help="HRA の v1.2/models のフォルダ")
    ap.add_argument("--out", default=os.path.join(SKILL, "assets", "organs"))
    ap.add_argument("--only", default="", help="カンマ区切りの id（既定は全部）")
    ap.add_argument("--scale", type=float, default=0.95)
    a = ap.parse_args()
    import trimesh, fast_simplification
    body = trimesh.load(os.path.join(SKILL, "assets", "body.glb"), force="scene")
    heart = None
    for node in body.graph.nodes_geometry:
        T, gname = body.graph[node]
        if gname == "heart": hb = body.geometry[gname].copy(); hb.apply_transform(T); heart = hb
    hra_heart = trimesh.load(os.path.join(a.src, "VH_M_Heart.glb"), force="scene")
    S = a.scale; t = heart.bounds.mean(0) - hra_heart.bounds.mean(0) * S
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    os.makedirs(a.out, exist_ok=True)
    cat_path = os.path.join(a.out, "organs.json")
    cat = json.load(open(cat_path, encoding="utf-8")) if os.path.exists(cat_path) else {}
    organs = cat.get("organs", {})
    for oid, ja, fname, bone, faces, color, src in CATALOG:
        if only and oid not in only: continue
        gate(src); p = os.path.join(a.src, fname)
        if not os.path.exists(p): sys.exit(f"{fname} が {a.src} に無い（git sparse-checkout で取る）")
        parts = world_meshes(p); total = sum(len(g.faces) for _, g in parts)
        sc = trimesh.Scene(); kept = 0
        for name, g in parts:
            g.vertices = g.vertices * S + t
            want = max(40, int(faces * len(g.faces) / total))
            if len(g.faces) > want:
                v, f = fast_simplification.simplify(np.asarray(g.vertices, np.float32), np.asarray(g.faces, np.int32), target_reduction=1 - want / len(g.faces))
                g = trimesh.Trimesh(v, f, process=True)
            if len(g.faces) < 8: continue
            g.visual = trimesh.visual.ColorVisuals(g); sc.add_geometry(g, node_name=name[:60], geom_name=name[:60]); kept += len(g.faces)
        glb = os.path.join(a.out, oid + ".glb"); sc.export(glb)
        b = sc.bounds; lic = OK[src["license"]]
        organs[oid] = {"ja": ja, "file": oid + ".glb", "bone": bone, "color": color, "faces": kept, "from_faces": total, "parts": len(sc.geometry),
                       "center_mm": [round(float(x) * 1000, 1) for x in b.mean(0)], "size_mm": [round(float(x) * 1000, 1) for x in (b[1] - b[0])],
                       "hra_file": fname, "title": src["title"], "author": src["author"], "source": src["source"], "license": lic[0], "license_url": lic[1], "publish": True,
                       "changes": f"面を {total} から {kept} に減らし、人体（body.glb）の座標に合わせた（倍率 {S}、移動 {[round(float(x), 4) for x in t]} m）"}
        print(f"{oid:16s} {ja:8s} 面 {total:>7d} → {kept:>6d}  {os.path.getsize(glb) / 1024:7.0f} KB  中心 {organs[oid]['center_mm']} mm")
    cat = {"about": "臓器の 3D の台帳。build_page.py の --scene に {\"kind\":\"organ\",\"id\":\"kidney_L\"} と書くと読み込む。座標は body.glb と同じ（m、y が上、+x が体の左、+z が前）",
           "align": {"scale": S, "translate_m": [round(float(x), 5) for x in t], "how": "HRA の心臓の外接箱の中心を body.glb の心臓に合わせ、倍率で体の前後の厚みに収める"},
           "credit": "臓器の 3D：" + HRA["title"] + "（" + HRA["author"] + "）、CC BY 4.0。形を軽くし、人体に合わせて位置と大きさを変えた。出どころ " + HRA["source"],
           "builtin": {k: {"ja": v[0], "from": v[1]} for k, v in BUILTIN.items()},
           "organs": organs}
    json.dump(cat, open(cat_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("台帳：", cat_path)


if __name__ == "__main__":
    main()
