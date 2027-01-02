#!/usr/bin/env python3
"""scene3d：小道具・カメラ・寸法を自由に置いた 3D の図のページを作る（visual-orchestrator の kit）。

  python3 build_page.py --def layout.json [--out site] [--title "題"]
  python3 build_page.py --catalog [--out site]          # 小道具の一覧（カタログ）のページ

定義（JSON）の書き方は README.md。出力は site/index.html（中身だけ。Artifact 用）と site/test.html（単体で開ける）。
"""
import argparse, json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); KIT = os.path.dirname(H)
ap = argparse.ArgumentParser(); ap.add_argument("--def", dest="defs"); ap.add_argument("--assets", help="取り込んだ 3D モデル（<名前>.glb と <名前>.json）の置き場所。既定は、定義のあるフォルダの assets/simready"); ap.add_argument("--local-only", action="store_true", help="再配布できない素材を、手元で見るだけのページに入れる（公開しない）"); ap.add_argument("--bio", help="anatomy-bio の場所（人 person を置くとき。既定は、スキルの並ぶフォルダの anatomy-bio）"); ap.add_argument("--catalog", action="store_true"); ap.add_argument("--quality", choices=["std", "hq"], help="描画の質（定義の quality を上書き）。hq は影・環境光・ACES の色調・金属とガラスの映り込み・床の接地の影"); ap.add_argument("--three", help="three.js を npm pack で展開したフォルダ（package/）。ネットが閉じた環境で、出力に three/ を置いて CDN の代わりにする（撮影用）"); ap.add_argument("--out", default="site"); ap.add_argument("--title")
a = ap.parse_args()
if not a.defs and not a.catalog: sys.exit("入れる定義を --def で渡す（小道具の一覧は --catalog）。何も渡さないと作らない。")
rd = lambda *p: open(os.path.join(*p), encoding="utf-8").read()
P3 = rd(KIT, "props3d", "props3d.js").replace('if (typeof module !== "undefined") module.exports = { createProps3D };', "")
PACKS = os.path.join(KIT, "props3d", "packs")
if not os.path.exists(os.path.join(PACKS, "registry.json")) and os.path.exists(os.path.join(PACKS, "_bundle.tar.gz")):   # claude.ai の zip では 1 つに束ねてある。初めて使うときに開く
    import tarfile
    with tarfile.open(os.path.join(PACKS, "_bundle.tar.gz")) as t: t.extractall(PACKS, filter="data")
REG = json.load(open(os.path.join(PACKS, "registry.json"), encoding="utf-8")); PACK_OF = {x["kind"]: x["pack"] for x in REG["parts"]}
def with_packs(props):
    """部品パック（kit/props3d/packs/）のうち、定義の kind に要る物だけを props3d.js の後に足す。ロボットの関節の定義は、使う名前の物だけ入れる"""
    need = sorted({PACK_OF[p["kind"]] for p in props if p.get("kind") in PACK_OF})
    if not need: return P3
    lib = {"scales": {k: v for k, v in json.load(open(os.path.join(PACKS, "scales.json"), encoding="utf-8")).items() if k[0] != "_"}, "robots": {}, "optics": {x["kind"]: x["optic"] for x in REG["parts"] if "optic" in x}}
    for p in props:
        if PACK_OF.get(p.get("kind")) != "deskrobot" or p["kind"] not in ("robot_arm", "workspace_shell") or isinstance(p.get("robot"), dict): continue
        n = p.get("robot", "desk_arm"); f = os.path.join(PACKS, "robots", f"{n}.json")
        if not re.fullmatch(r"[\w-]+", n) or not os.path.exists(f): sys.exit(f"ロボットの定義「{n}」が無い（使えるのは {'・'.join(sorted(x[:-5] for x in os.listdir(os.path.join(PACKS, 'robots')) if x.endswith('.json')))}。新しい形は robots/ に 1 つ足すか、robot に定義そのものを書く）。ページは作っていない。")
        lib["robots"][n] = json.load(open(f, encoding="utf-8"))
    return P3 + "\ncreateProps3D.lib=" + json.dumps(lib, ensure_ascii=False) + ";\n" + "\n".join(rd(PACKS, n + ".js") for n in need)
def write(out, title):
    os.makedirs(a.out, exist_ok=True)
    if a.three:   # three.js をローカルに置き、CDN の代わりにする（撮影用。Artifact の公開には使わない）
        import shutil
        if not os.path.exists(os.path.join(a.three, "build", "three.module.js")): sys.exit("--three には、npm pack three@0.160.0 を展開した package/ を渡す（build/three.module.js がある所）")
        shutil.rmtree(os.path.join(a.out, "three"), ignore_errors=True); shutil.copytree(a.three, os.path.join(a.out, "three"), ignore=shutil.ignore_patterns("*.md", "src", "examples/fonts", "examples/jsm/libs", "examples/*.html"))
        out = out.replace("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js", "./three/build/three.module.js").replace("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/", "./three/examples/jsm/")
    open(os.path.join(a.out, "index.html"), "w", encoding="utf-8").write(out)
    open(os.path.join(a.out, "test.html"), "w", encoding="utf-8").write('<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>' + title + '</title></head><body style="margin:0">' + out + "</body></html>")
import base64
missing = []   # 置けない物（名前・理由）。自作の形で黙って埋めない：一覧にして出し、利用者に確認する（kit/illust.md「足りない部品は確認する」）
def report():
    if not missing: return
    os.makedirs(a.out, exist_ok=True); json.dump([{"name": n, "reason": r} for n, r in missing], open(os.path.join(a.out, "missing.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("\n置けない物（名前・理由）：", file=sys.stderr)
    for n, r in missing: print(f"  ・{n}：{r}", file=sys.stderr)
    sys.exit("ページは作っていない。自作の形で黙って埋めず、物ごとに利用者へ確認する（候補：SimReady の別の物／組み込み小道具で代用／自作で設計して足す／絵から外す。推奨も示す）。決まったら定義を直して作り直す。一覧は " + os.path.join(a.out, "missing.json"))
def bio_code(props, overrides=None):
    """人（person）があれば、anatomy-bio の人体の部品（biobody.js）と姿勢を返し、体のデータを <out>/data/body.glb.txt に書く"""
    if not any(p.get("kind") == "person" for p in props): return ""
    root = os.path.dirname(os.path.dirname(KIT))
    cand = [a.bio] if a.bio else [os.path.join(root, "anatomy-bio"), os.path.join(root, "anthropic-skills", "anatomy-bio"), "/mnt/skills/user/anatomy-bio", os.path.expanduser("~/.claude/skills/anatomy-bio")]
    bio = next((c for c in cand if c and os.path.exists(os.path.join(c, "scripts", "biobody.js")) and os.path.exists(os.path.join(c, "assets", "body.glb"))), None)
    if not bio:
        for p in props:
            if p.get("kind") == "person": missing.append((p.get("label_ja") or p.get("id") or "人", "人（person）を置くには anatomy-bio が要る（scripts/biobody.js と assets/body.glb）。--bio で anatomy-bio のフォルダを渡す。人の模型はほかのものを使わない"))
        return ""
    sm = json.load(open(os.path.join(bio, "assets", "scene_meta.json"), encoding="utf-8"))
    for pn, js in (overrides or {}).items():   # 姿勢の上書き：定義の pose_overrides。関節の向き（単位ベクトルでなくてもよい）を、関節ごとに差し替える（書いていない関節は元のまま）
        if pn not in sm["poses"]: sys.exit(f"pose_overrides の姿勢「{pn}」は無い（使えるのは {'・'.join(sm['poses'])}）")
        bad = [j for j in js if j not in sm["joints"] and j not in ("hips", "neck") and not any(j == f"{n}.{sd}" for n in ("upper_arm", "forearm", "hand", "thigh", "shin", "foot") for sd in "LR")]
        if bad: sys.exit(f"pose_overrides「{pn}」の関節「{'・'.join(bad)}」が分からない（例：upper_arm.R・forearm.L・hand.R・thigh.L・shin.R・neck・hips）")
        sm["poses"][pn] = {**sm["poses"][pn], **{j: v for j, v in js.items()}}
    for p in props:
        if p.get("kind") == "person" and p.get("pose", "rest") not in sm["poses"]: sys.exit(f"人の姿勢「{p.get('pose')}」は無い（使えるのは {'・'.join(sm['poses'])}）")
    bm = {"poses": sm["poses"], "joints": sm["joints"], "anchors": sm.get("anchors", {}), "places": {"rest": {"eyes": sm["places"]["rest"]["eyes"]}}}
    os.makedirs(os.path.join(a.out, "data"), exist_ok=True)
    open(os.path.join(a.out, "data", "body.glb.txt"), "w").write(base64.b64encode(open(os.path.join(bio, "assets", "body.glb"), "rb").read()).decode())
    print(f"人の模型：anatomy-bio（{bio}）→ {a.out}/data/body.glb.txt（公開するときは、このファイルも一緒に載せる）")
    return rd(bio, "scripts", "biobody.js") + "\nconst BIOMETA=" + json.dumps(bm) + ";"
if a.catalog:
    items = json.load(open(os.path.join(H, "catalog.json"), encoding="utf-8")); title = a.title or "小道具の一覧"
    items += [{"group": 4 + REG["groups"].index(x["group"]), "kind": x["kind"], "ja": x["ja"], "note": x.get("note", ""), "def": {"kind": x["kind"], **x.get("def", {})}} for x in REG["parts"]]   # 部品パックは台帳（packs/registry.json）から
    write(rd(H, "catalog.tpl.html").replace("%%PACKS%%", "".join(f'<h2>{g}</h2><div class="grid" id="g{4 + i}"></div>' for i, g in enumerate(REG["groups"]))).replace("%%TITLE%%", title).replace("%%PROPS3D%%", with_packs([i.get("def") or {} for i in items])).replace("%%BIO%%", bio_code([i.get("def") or {} for i in items]) or "const BIOMETA=null;").replace("%%ITEMS%%", json.dumps(items, ensure_ascii=False)), title)
    print(f"catalog {len(items)} 個 → {a.out}/index.html"); sys.exit(0)
d = json.load(open(a.defs, encoding="utf-8"))
if a.quality: d["quality"] = a.quality
title = a.title or d.get("title_ja") or "配置の図"; d["title_ja"] = title
if any(str(p.get("kind")).startswith("cam_") for p in d.get("props", [])):   # カメラの部品：aim_at の向きと、写る範囲・物に隠れる所を計算して入れる（平面図と同じ計算）
    sys.path.insert(0, os.path.join(KIT, "dataplots")); import calc_camera
    try: d = calc_camera.prepare(d)
    except (KeyError, ValueError) as e: sys.exit(f"カメラの計算ができない：{e.args[0]}。ページは作っていない。")
    for p in d["props"]:
        if p["kind"] == "cam_coverage" and "frac" in p: print("写る範囲（床から {} mm、{}）：写る {:.0f} %・物に隠れる {:.0f} %・画角の外 {:.0f} %（物の中を除く面積に対する割合）".format(p["plane"], "・".join(p.get("cams") or ["全部のカメラ"]), *(100 * p["frac"][k] for k in ("seen", "hidden", "outside"))))
props = d.get("props", []); assets = {}
_src = rd(KIT, "props3d", "props3d.js"); _blk = _src[_src.index("const CATALOG = {"):_src.index("/* ---------- 寸法")]
KNOWN = set(re.findall(r'\["(\w+)", "', _blk)) | {"cable", "tube", "person", "asset", "label", "frustum", "arrow", "camera"} | set(PACK_OF)
for p in props:
    if p.get("kind") not in KNOWN: missing.append((p.get("label_ja") or p.get("id") or p.get("kind"), f"部品の種類「{p.get('kind')}」が組み込みの小道具に無い（build_page.py --catalog で一覧）"))
# 形だけの部品（箱・円柱・輪など）に本物の物の名札を付けない（わら人形に見える元。parts/AVOID.md）。
# 模式図として見せると利用者が了承したときだけ、定義に "schematic": true を書く（ページの出典の欄に「形は模式」と出る）
ABSTRACT = {"box", "rbox", "cyl", "sphere", "ellipsoid", "cone", "torus", "plate", "tube"}
named = [p for p in props if p.get("kind") in ABSTRACT and p.get("label_ja")]
if named and not d.get("schematic"):
    for p in named: print(f"  ・{p['label_ja']}（{p['kind']}）", file=sys.stderr)
    sys.exit("形だけの部品に、本物の物の名札が付いている（上の一覧）。箱や輪のまま「座面」「ハンドル」と呼ぶと、わら人形に見える。"
             "組み込みの小道具（build_page.py --catalog で一覧）か、取り込んだモデル（kind=asset）に置き換える。合う物が無ければ、自作で黙って埋めず利用者に確認する。"
             "模式図として見せると利用者が了承したときだけ、定義に \"schematic\": true を書く（ページに「形は模式」と出る）。ページは作っていない。")
if named: d["__schematic_names"] = [p["label_ja"] for p in named]
# 手を物に届かせる（段階 7 の 7-7）：person の "reach": {"R": "wheel.grip_r", "L": {"at": "wheel.grip_l", "by": "palm"}}。目標の id が定義に無ければ止める。握る形の palm・hand・grip・gap も確かめる
_ids = {p.get("id") for p in props if p.get("id")} | {t.get("id") for t in d.get("targets", []) if t.get("id")}
for p in props:
    if p.get("kind") != "person" or not p.get("reach"): continue
    if not isinstance(p["reach"], dict) or not set(p["reach"]) <= {"R", "L"}: sys.exit(f"人「{p.get('id')}」の reach は {{\"R\": …, \"L\": …}}（右手・左手）で書く。ページは作っていない。")
    for s, v in p["reach"].items():
        o = v if isinstance(v, dict) else {"at": v}; at = o.get("at")
        if o.get("by", "palm") not in ("palm", "tip", "wrist"): sys.exit(f"人「{p.get('id')}」の reach.{s}.by は palm・tip・wrist のどれか。ページは作っていない。")
        g = o.get("grip")
        if g is not None and not (isinstance(g, bool) or (isinstance(g, (int, float)) and 0 <= g <= 1)): sys.exit(f"人「{p.get('id')}」の reach.{s}.grip は 0〜1 の数か true・false（指の曲げ方）。ページは作っていない。")
        if o.get("gap") is not None and not (isinstance(o["gap"], (int, float)) and 0 <= o["gap"] <= 0.2): sys.exit(f"人「{p.get('id')}」の reach.{s}.gap は手のひらと目標の間の長さ（m、0〜0.2）。ページは作っていない。")
        for kk in ("palm", "hand"):
            w = o.get(kk)
            if w is None or (isinstance(w, list) and len(w) == 3): continue
            if not isinstance(w, str) or w.replace("anchor:", "").split(".")[0] not in _ids:
                sys.exit(f"人「{p.get('id')}」の reach.{s}.{kk} は向き [x, y, z] か、向ける先の点（部品か対象の id.点）。「{w}」が無い。ページは作っていない。")
        if isinstance(at, list) and len(at) == 3: continue
        if not isinstance(at, str) or at.replace("anchor:", "").split(".")[0] not in _ids:
            sys.exit(f"人「{p.get('id')}」の reach.{s} の目標「{at}」が無い（部品か対象の id.点、または [x, y, z]）。ページは作っていない。")
# カメラの取り付け（mount）：支柱の先の点。部品の id.点 か [x, y, z]（mm）
for p in props:
    m = p.get("mount")
    if p.get("kind") != "camera" or m is None or (isinstance(m, list) and len(m) == 3): continue
    if not isinstance(m, str) or m.split(".")[0] not in _ids:
        sys.exit(f"カメラ「{p.get('id')}」の mount は取り付ける点（部品の id.点、例 \"wheel.column_top\"）か [x, y, z]。「{m}」が無い。ページは作っていない。")
# モニターの画面の波形（trace）：数の並び。画面いっぱいに描くので、2 つ以上の数が要る
for p in props:
    t = p.get("trace")
    if p.get("kind") != "monitor" or t is None: continue
    if not isinstance(t, list) or len(t) < 2 or not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in t):
        sys.exit(f"モニター「{p.get('id')}」の trace は画面に描く波形の数の並び（2 つ以上）。ページは作っていない。")
BIO = bio_code(props, d.get("pose_overrides"))
srcs = sorted({p["src"] for p in props if p.get("kind") == "asset"})
if srcs:   # 取り込んだ 3D モデル（kit/simready で GLB にしたもの）。許可を確かめてから入れる
    adir = a.assets or os.path.join(os.path.dirname(os.path.abspath(a.defs)), "assets", "simready")
    for n in srcs:
        g, m = os.path.join(adir, n + ".glb"), os.path.join(adir, n + ".json")
        if not os.path.exists(g) or not os.path.exists(m): missing.append((n, f"取り込んだモデルが {adir} に無い。python3 kit/simready/simready.py fetch {n} --dest {adir} で取り込む（許可が合わない・ネットが閉じているときは取り込めない）")); continue
        meta = json.load(open(m, encoding="utf-8"))
        if not meta.get("publish", False):
            if not a.local_only: missing.append((n, f"再配布できない素材（許可：{meta.get('license')}）。公開するページには入れられない。手元で見るだけなら --local-only を付ける")); continue
            d["__local_only"] = True
        assets[n] = {"b64": base64.b64encode(open(g, "rb").read()).decode(), "meta": {k: meta.get(k) for k in ("name", "license", "credit", "source", "size_m", "publish", "author", "title")}}
    # 出典の文は、提供元と許可ごとに 1 行にまとめる（名前を並べる）
    grp = {}
    for n, v in assets.items(): grp.setdefault((v["meta"].get("credit", "").split("：", 1)[-1].rsplit("出どころ", 1)[0], v["meta"].get("publish")), []).append((n, v["meta"].get("source", "")))
    d["__asset_credits"] = [("" if pub else "【公開不可】") + "3D モデル " + "・".join("「" + n + "」" for n, _ in ns) + "：" + body + "出どころ " + " , ".join(u for _, u in ns) for (body, pub), ns in grp.items()]
    report()
    tot = sum(len(v["b64"]) for v in assets.values())
    if tot > 9e6: print(f"注意：取り込んだモデルの合計が {tot // 1000000} MB。Artifact の上限（16 MB）に近い。simready.py の --tris を下げて取り込み直す。", file=sys.stderr)
report()
out = (rd(H, "page.tpl.html").replace("%%TITLE%%", title).replace("%%FIT%%", rd(KIT, "fit.js") + "\n" + rd(KIT, "stage", "stage.js") + "\n(function(){const s=document.createElement('style');s.textContent=" + json.dumps(rd(KIT, "stage", "stage.css")) + ";document.head.appendChild(s)})();").replace("%%PROPS3D%%", with_packs(props)).replace("%%DEF%%", json.dumps(d, ensure_ascii=False).replace("</", "<\\/")).replace("%%BIO%%", BIO or "const BIOMETA=null;").replace("%%ASSETS%%", json.dumps(assets, ensure_ascii=False)))
write(out, title)
print(f"page {len(out) // 1024} KB ・ 部品 {len(d.get('props', []))} 個 ・ カメラ {sum(1 for p in d.get('props', []) if p.get('kind') == 'camera' or str(p.get('kind')).startswith('cam_') and p['kind'] != 'cam_coverage')} 台 → {a.out}/index.html")
