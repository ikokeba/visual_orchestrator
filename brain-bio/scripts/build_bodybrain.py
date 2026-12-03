#!/usr/bin/env python3
"""build_bodybrain.py — 体（anatomy-bio の運転席の人体、血管を透かす）と脳（ポリゴン調）を 1 画面に並べ、同じ時間の軸で動かす図を作る（brain-bio）

  python3 scripts/build_bodybrain.py examples/syncope-driving.json --out site [--standalone] [--anatomy ../anatomy-bio]

場面（JSON）：duration（秒）、tracks（キーフレーム [[秒, 値], …]。sbp・hr・cbf・pool・slump と、brainRoles の各役の名前）、phases（t0・t1・short・title・text）、
chart（グラフに描く track と色・範囲）、brainRoles（光らせる部位の組：regions・label・sub・color・anchor）、bodyLabels（at：heart・carotid・leg・head）、marks、note。
体の模型は anatomy-bio のもの（BodyParts3D、CC BY 4.0）。anatomy-bio が同じ場所（スキルの並ぶフォルダ）に入っている必要がある。
"""
import argparse, base64, html, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
ap = argparse.ArgumentParser(); ap.add_argument("scene"); ap.add_argument("--out", default="site"); ap.add_argument("--standalone", action="store_true"); ap.add_argument("--anatomy")
a = ap.parse_args()
AB = next((p for p in [a.anatomy, os.path.join(ROOT, "..", "anatomy-bio"), "/mnt/skills/user/anatomy-bio", "/mnt/skills/private/anatomy-bio"] if p and os.path.exists(os.path.join(p, "scripts", "biobody.js"))), None)
if not AB: sys.exit("anatomy-bio が見つかりません（--anatomy で場所を指定）")
sc = json.load(open(a.scene, encoding="utf-8")); meta = json.load(open(os.path.join(ROOT, "assets", "regions.json"), encoding="utf-8"))
ids = {r["id"] for r in meta["regions"]}
for role, o in sc.get("brainRoles", {}).items():
    bad = [x for x in o.get("regions", []) + ([o["anchor"]] if o.get("anchor") else []) if x not in ids]
    if bad: sys.exit(f"brainRoles.{role}：部位「{', '.join(bad)}」がありません")
    if role not in sc["tracks"]: sys.exit(f"tracks に「{role}」（脳の役の血流）がありません")
for k in ("sbp", "hr", "cbf", "pool", "slump"):
    if k not in sc["tracks"]: sys.exit(f"tracks に「{k}」がありません")
cfg = dict(sc); cfg["meta"] = meta; cfg["lowpoly"] = json.load(open(os.path.join(ROOT, "assets", "lowpoly.json")))
cfg["bodyMeta"] = json.load(open(os.path.join(AB, "assets", "scene_meta.json"), encoding="utf-8"))
body = base64.b64encode(open(os.path.join(AB, "assets", "body.glb"), "rb").read()).decode(); brain = base64.b64encode(open(os.path.join(ROOT, "assets", "brain.glb"), "rb").read()).decode()
if a.standalone: cfg["bodyInline"] = body; cfg["brainInline"] = brain
t = open(os.path.join(ROOT, "templates", "bodybrain.tpl.html"), encoding="utf-8").read()
t = t.replace("__TITLE__", html.escape(sc.get("title", ""))).replace("__PRE__", html.escape(sc.get("pre", ""))).replace("__LEAD__", html.escape(sc.get("lead", "")))
t = t.replace("/*__BIOBODY__*/", open(os.path.join(AB, "scripts", "biobody.js"), encoding="utf-8").read().replace("</script", "<\\/script"))
t = t.replace("__CFG__", json.dumps(cfg, ensure_ascii=False).replace("</", "<\\/"))
os.makedirs(os.path.join(a.out, "data"), exist_ok=True); open(os.path.join(a.out, "index.html"), "w", encoding="utf-8").write(t)
if not a.standalone:
    open(os.path.join(a.out, "data", "body.glb.txt"), "w").write(body); open(os.path.join(a.out, "data", "brain.glb.txt"), "w").write(brain)
print(f"wrote {a.out}/index.html（{len(t)//1024} KB）")
