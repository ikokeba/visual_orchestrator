"""page.tpl.html と scene_meta.json から、回せるページ（site/index.html）と人体のデータ（site/data/body.glb.txt）を作る。
作業フォルダにそれらが無ければ、このスキルの templates/・assets/ のものを使う（どのフォルダからでも回せる）。

成果物：依頼に出てくる場所と姿勢だけを入れる。
    python3 build_page.py --places seat            # 運転席だけ（場所の選択は出さない）
    python3 build_page.py --places rest,T --start T
  場所の名前：rest（立位）・T（腕を横に）・seat（運転席）・passenger・rear・office・living・fa・lab。
  依頼に無い場所（運転席・FA など）を入れない。どれを入れるかは作る前に利用者に確かめる。

見本帳（このスキルの試し・見せる用）：
    python3 build_page.py --samples                # 9 つの場所を全部入れる
"""
import argparse, json, os, sys
H = os.path.dirname(os.path.abspath(__file__))
def _props3d():   # 小道具の部品は visual-orchestrator の kit が元（部品が多い）。隣に無いときだけ手元の写しを使う
    for c in (os.path.join(H, "..", "..", "visual-orchestrator", "kit", "props3d", "props3d.js"), os.path.join(H, "props3d.js")):
        if os.path.exists(c): return c
def _stage(d):   # 共通の決まり（stage.css・stage.js）を、fit.js のあとに足す
    import json as _j
    return "\n" + open(os.path.join(d, "stage.js"), encoding="utf-8").read() + "\n(function(){const s=document.createElement('style');s.textContent=" + _j.dumps(open(os.path.join(d, "stage.css"), encoding="utf-8").read()) + ";document.head.appendChild(s)})();"
ap = argparse.ArgumentParser()
ap.add_argument("--places", help="入れる場所（カンマ区切り）")
ap.add_argument("--start", help="最初に見せる場所（既定は --places の先頭）")
ap.add_argument("--samples", action="store_true", help="場所を全部入れた見本帳を作る")
ap.add_argument("--mode", choices=["pulse", "layout"], default="pulse", help="pulse（既定。脈の到着時刻の説明）／layout（配置の説明。脈のモニター・注記・解説を出さず、体・小道具・カメラ・寸法と 3 面図だけにする）"); ap.add_argument("--lead", help="題の下の説明文"); ap.add_argument("--vessels", choices=["on", "off"], help="血管（動脈・静脈・心臓）を見せるか。既定は layout で off（肌だけ）、pulse で on。生体センシングを一緒に説明するときだけ on"); ap.add_argument("--measure", choices=["none", "dims", "full"], default="none", help="カメラの配置の数値。none（既定。出さない）／dims（図に距離と角度）／full（さらに 3 面図と一覧表）。頼まれたときだけ付ける"); ap.add_argument("--assets", help="取り込んだ 3D モデルの置き場所（既定は --scene のあるフォルダの assets/simready）"); ap.add_argument("--local-only", action="store_true", help="再配布できない素材を、手元で見るだけのページに入れる"); ap.add_argument("--scene", help="足す小道具・カメラの定義（JSON。props3d の書き方、mm）"); ap.add_argument("--title", help="ページの題（既定は見本帳の題）"); ap.add_argument("--look", choices=["screen", "plate", "cinema"], help="開いたときの見た目（既定 screen）。cinema は暗い背景・縁の光・弱いブルーム（NHK 風。スライドの入口の絵に）")
a = ap.parse_args()
if not a.places and not a.samples:
    ap.error("成果物なら --places で入れる場所を渡す（例 --places seat）。見本帳なら --samples")
_S = os.path.dirname(H)   # スキルのフォルダ
_pick = lambda n, sub: n if os.path.exists(n) else os.path.join(_S, sub, n)
t = open(_pick("page.tpl.html", "templates"), encoding="utf-8").read(); meta = json.load(open(_pick("scene_meta.json", "assets"), encoding="utf-8"))
keys = list(meta["places"].keys()) if a.samples else [k.strip() for k in a.places.split(",") if k.strip()]
bad = [k for k in keys if k not in meta["places"]]
if bad: ap.error("無い場所：" + ", ".join(bad) + "（ある場所：" + ", ".join(meta["places"]) + "）")
meta["places"] = {k: meta["places"][k] for k in keys}
start = a.start or ("T" if a.samples else keys[0])
vessels = (a.vessels or ("off" if a.mode == "layout" else "on")) == "on"
if a.mode == "pulse" and not vessels: print("注意：pulse は血管の脈を見せるページ。--vessels off だと脈が見えない", file=sys.stderr)
CFG = {"start": start, "order": keys, "mode": a.mode, "lead": a.lead, "measure": a.measure, "vessels": vessels}
if a.look: CFG["look"] = a.look
if a.scene:   # 依頼で足す小道具・カメラ（props3d の書き方、mm）。{"place": "lab", "props": [...]} か、その配列
    ex = json.load(open(a.scene, encoding="utf-8")); ex = ex if isinstance(ex, list) else [ex]; CFG["extra"] = {}
    for e in ex:
        if e.get("place") not in keys: ap.error("--scene の place「%s」が --places に無い" % e.get("place"))
        CFG["extra"][e["place"]] = {"props": e.get("props", []), "hide": e.get("hide", []), "cams": e.get("cams", True)}
    # 臓器（assets/organs。organs_import.py で HRA から作ったもの）。{"kind":"organ","id":"kidney_L","color":"#a8323e","opacity":0.9}
    oc_path = _pick("organs.json", os.path.join("assets", "organs")); OC = json.load(open(oc_path, encoding="utf-8")) if os.path.exists(oc_path) else {"organs": {}, "builtin": {}}
    names = {}
    for k, v in list(OC["organs"].items()) + list(OC.get("builtin", {}).items()): names.setdefault(v["ja"].split("（")[0], set()).add(k)
    PRIM = {"sphere", "ellipsoid", "box", "cylinder", "capsule", "cone"}
    for e in ex:
        ids = {p.get("id") for p in e.get("props", []) if p.get("kind") == "organ"}
        for p in e.get("props", []):
            if p.get("kind") == "organ" and p.get("id") not in OC["organs"] and p.get("id") not in OC.get("builtin", {}):
                ap.error("臓器「%s」は台帳（assets/organs/organs.json）に無い。ある臓器：%s" % (p.get("id"), "・".join(OC["organs"])))
        # 臓器を球や箱で代わりに描かない（2026-12-19 の試運転で、腎臓・脳・目を球で描いていた）。名札に臓器の名前があり、その臓器を "organ" で読んでいないのに、
        # 同じ場所に形だけの部品（球・箱など）があれば止める。わざと模式にするときは、その部品に "stand_in": true を書く
        prims = [p for p in e.get("props", []) if p.get("kind") in PRIM and not p.get("stand_in")]
        for p in e.get("props", []):
            txt = p.get("text") or p.get("label_ja") or ""
            for n, ks in names.items():
                if txt.startswith(n) and prims and not (ks & ids) and not (ks & set(OC.get("builtin", {}))):
                    ap.error("名札「%s」の%sを、球や箱で代わりに描かない。{\"kind\":\"organ\",\"id\":\"%s\"} で本物の形を読む（使える id：%s。模式でよいなら、その部品に \"stand_in\": true）" % (txt[:20], n, sorted(ks)[0], "・".join(sorted(ks))))
    want = {}
    for e in ex:
        for p in e.get("props", []):
            if p.get("kind") == "organ" and p["id"] in OC["organs"]:
                w = want.setdefault(p["id"], {"places": [], "color": p.get("color") or OC["organs"][p["id"]]["color"], "opacity": p.get("opacity", 1.0)}); w["places"].append(e["place"])
            if p.get("kind") == "organ" and p["id"] in OC.get("builtin", {}):
                CFG["heart"] = {"color": p.get("color") or "#b34a42", "opacity": p.get("opacity", 1.0)}
    # 場面ごとの見え方：--scene の "view": {"y": 1.1, "h": 0.6, "w": 0.6, "az": 0}（m・rad）。スライドに埋め込む 3D の枠合わせに使う
    for e in ex:
        v = e.get("view")
        if v:
            bad = [k for k in v if k not in ("y", "h", "w", "az", "cx", "cz")]
            if bad: ap.error("view に使えない項目：%s（y・h・w・az・cx・cz）" % "・".join(bad))
            CFG.setdefault("views", {})[e["place"]] = v
    # 臓器を出す場面では、強調する臓器（"organ" で並べたもの）だけを色付きで描き、血管・心臓など他の中身は描かない（2026-12-19 の要望「関係ない臓器が黒く写って見にくい」）。
    # 肌は透ける見た目のまま。血管も一緒に見せたいときだけ --vessels on を明示する。
    if (want or "heart" in CFG) and a.vessels != "on":
        CFG["organ_view"] = True; CFG["vessels"] = True
    if want:
        import base64
        CFG["organs"] = {}
        for k, w in want.items():
            o = OC["organs"][k]; g = os.path.join(os.path.dirname(oc_path), o["file"])
            if not o.get("publish"): ap.error(f"臓器「{k}」は再配布できない素材（{o.get('license')}）")
            CFG["organs"][k] = {"b64": base64.b64encode(open(g, "rb").read()).decode(), "bone": o["bone"], **w}
        CFG["organ_credits"] = [OC["credit"]] + sorted({"脳の 3D：" + OC["organs"][k]["author"] for k in want if k == "brain"} | {"大腸の 3D：" + OC["organs"][k]["author"] for k in want if k == "large_intestine"})
    # 取り込んだ 3D モデル（visual-orchestrator の kit/simready で GLB にしたもの）。許可を確かめてから入れる
    srcs = sorted({p["src"] for e in ex for p in e.get("props", []) if p.get("kind") == "asset"})
    if srcs:
        import base64
        adir = a.assets or os.path.join(os.path.dirname(os.path.abspath(a.scene)), "assets", "simready"); CFG["assets"] = {}; grp = {}
        for n in srcs:
            g, m = os.path.join(adir, n + ".glb"), os.path.join(adir, n + ".json")
            if not (os.path.exists(g) and os.path.exists(m)): ap.error(f"取り込んだモデル「{n}」が {adir} に無い。先に visual-orchestrator の kit/simready/simready.py fetch {n} --dest {adir}")
            am = json.load(open(m, encoding="utf-8"))   # meta（場所の定義）と取り違えない
            if not am.get("publish", False):
                if not a.local_only: ap.error(f"「{n}」は再配布できない素材（許可：{am.get('license')}）。公開するページには入れられない。手元で見るだけなら --local-only")
                CFG["local_only"] = True
            CFG["assets"][n] = {"b64": base64.b64encode(open(g, "rb").read()).decode(), "meta": {k: am.get(k) for k in ("name", "license", "source", "publish", "size_m")}}
            body = am.get("credit", "").split("：", 1)[-1].rsplit("出どころ", 1)[0]; grp.setdefault((body, am.get("publish")), []).append((n, am.get("source", "")))
        CFG["asset_credits"] = [("" if pub else "【公開不可】") + "3D モデル " + "・".join("「" + n + "」" for n, _ in ns) + "：" + body + "出どころ " + " , ".join(u for _, u in ns) for (body, pub), ns in grp.items()]
out = (t.replace("%%META%%", json.dumps(meta, ensure_ascii=False)).replace("%%CFG%%", json.dumps(CFG))
       .replace("%%SVGZOOM%%", open(os.path.join(H, "svgzoom.js")).read()).replace("%%FIT%%", open(os.path.join(H, "fit.js")).read() + _stage(H))
       .replace("%%PROPS3D%%", open(_props3d(), encoding="utf-8").read().replace('if (typeof module !== "undefined") module.exports = { createProps3D };', "")))
if a.title:
    import re; out = re.sub(r'(<h1 id="t">)[^<]*(</h1>)', lambda m: m.group(1) + a.title + m.group(2), out, count=1); out = re.sub(r"<title>[^<]*</title>", "<title>" + a.title + "</title>", out, count=1)
# 外の 3D ファイルを読まない（claude.ai のページは外の取得が止まることがある。形はページの中か site/data/ に置く）
import re as _re
_ext = _re.findall(r"""(?:fetch|\.load(?:Async)?)\(\s*["'](https?://[^"']+\.(?:glb|gltf|obj|fbx|usdz?)(?:\.txt)?)["']""", out)
if _ext: ap.error("外の 3D ファイルを読もうとしている：" + "、".join(sorted(set(_ext))[:3]) + "。assets/ に取り込み、ページの中か site/data/ に置く")
os.makedirs("site", exist_ok=True); open("site/index.html", "w").write(out)
open("site/test.html", "w").write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + out + '</body></html>')
# 人体のデータ（Artifact は .glb を配れないので base64 の文字にする。ページは data/body.glb.txt を読む）
import base64 as _b64
_glb = _pick("body.glb", "assets"); os.makedirs("site/data", exist_ok=True)
if os.path.exists(_glb): open("site/data/body.glb.txt", "w").write(_b64.b64encode(open(_glb, "rb").read()).decode())
else: print("注意：body.glb が見つからない。site/data/body.glb.txt を書けなかった（ページは人体を読み込めない）", file=sys.stderr)
print("page", round(len(out) / 1e3), "KB", "場所:", ", ".join(keys))
