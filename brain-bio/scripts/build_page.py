#!/usr/bin/env python3
"""build_page.py — 脳のページを作る（brain-bio）

  python3 scripts/build_page.py <場面.json> --out site [--standalone]

場面（JSON）の書き方は SKILL.md の「場面の書き方」。出力：site/index.html と site/data/brain.glb.txt（Artifact は .glb を配れないので base64）。
--standalone は脳のデータもページに入れる（1 ファイル。handbook の図の中に置くときや手元で開くとき）。
"""
import argparse, base64, json, os, html
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
ap = argparse.ArgumentParser(); ap.add_argument("scene"); ap.add_argument("--out", default="site"); ap.add_argument("--standalone", action="store_true")
a = ap.parse_args()
sc = json.load(open(a.scene, encoding="utf-8")); meta = json.load(open(os.path.join(ROOT, "assets", "regions.json"), encoding="utf-8"))
ids = {r["id"] for r in meta["regions"]}; groups = set(meta["groups"])
def chk(lst, where):
    for x in lst or []:
        if x.startswith("group:"):
            if x[6:] not in groups: raise SystemExit(f"{where}：系「{x[6:]}」がありません（{', '.join(sorted(groups))}）")
        elif x not in ids: raise SystemExit(f"{where}：部位「{x}」がありません（assets/regions.json の id）")
for i, s in enumerate(sc.get("tour", [])): chk(s.get("focus"), f"tour[{i}]")
for i, s in enumerate(sc.get("stages", [])): chk(list((s.get("load") or {}).keys()), f"stages[{i}]")
chk(list((sc.get("desc") or {}).keys()), "desc")
glb = base64.b64encode(open(os.path.join(ROOT, "assets", "brain.glb"), "rb").read()).decode()
cfg = dict(sc); cfg["meta"] = meta
lp = os.path.join(ROOT, "assets", "lowpoly.json")
if os.path.exists(lp): cfg["lowpoly"] = json.load(open(lp))  # ポリゴン調の殻（約 40 KB）
if a.standalone: cfg["inline"] = glb
os.makedirs(os.path.join(a.out, "data"), exist_ok=True)
t = open(os.path.join(ROOT, "templates", "brain.tpl.html"), encoding="utf-8").read()
t = t.replace("__TITLE__", html.escape(sc.get("title", "脳"))).replace("__PRE__", html.escape(sc.get("pre", ""))).replace("__LEAD__", html.escape(sc.get("lead", "")))
t = t.replace("__CFG__", json.dumps(cfg, ensure_ascii=False).replace("</", "<\\/"))
open(os.path.join(a.out, "index.html"), "w", encoding="utf-8").write(t)
if not a.standalone: open(os.path.join(a.out, "data", "brain.glb.txt"), "w").write(glb)
print(f"wrote {a.out}/index.html（{len(t)//1024} KB）" + ("" if a.standalone else f" ・ data/brain.glb.txt（{len(glb)//1024} KB）"))
