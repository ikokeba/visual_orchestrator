"""templates/page.tpl.html に nndata.mjs・nnarch.mjs・svgzoom.js・fit.js・モデルの定義・文章（copy.md）を入れて、1 枚のページを作る。

成果物（依頼のモデルの図）：
    python3 scripts/build_page.py --def mymodel.json [--def other.json] [--out 出力フォルダ] [--title 題] [--hint 説明] [--illust]
  渡した定義だけを入れる。雛形（presets/）は入れず、雛形の選択・「定義を貼る」の欄も出さない。
  定義が 1 つなら、モデルの選択も出さない。題と説明は、定義の title_ja・desc_ja（無ければ --title・--hint）を使う。

雛形の見本帳（このスキルの試し・見せる用）：
    python3 scripts/build_page.py --samples
  presets/ の雛形を全部入れ、定義を貼って描き直す欄も出す。成果物には使わない。
"""
import argparse, json, re, os, glob
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def _stage(d):   # 共通の決まり（stage.css・stage.js）を、fit.js のあとに足す
    import json as _j
    return "\n" + open(os.path.join(d, "stage.js"), encoding="utf-8").read() + "\n(function(){const s=document.createElement('style');s.textContent=" + _j.dumps(open(os.path.join(d, "stage.css"), encoding="utf-8").read()) + ";document.head.appendChild(s)})();"
ap = argparse.ArgumentParser()
ap.add_argument("--def", dest="defs", action="append", default=[], help="入れるモデルの定義（JSON）。繰り返してよい")
ap.add_argument("--samples", action="store_true", help="雛形の見本帳を作る（presets/ を全部入れる）")
ap.add_argument("--edit", action="store_true", help="定義を貼って描き直す欄を出す（見本帳では既定で出す）")
ap.add_argument("--illust", action="store_true", help="挿絵モード（背景透明・文字なし・__nn.snapshot で撮る）にする。?illust を付けて開いても同じ")
ap.add_argument("--title"); ap.add_argument("--hint")
ap.add_argument("--out", default=os.path.join(H, "site"))
a = ap.parse_args()
if not a.defs and not a.samples:
    ap.error("成果物なら --def でモデルの定義を渡す。雛形の見本帳なら --samples を付ける")

s = open(os.path.join(H, "copy.md")).read(); sec = {}
for blk in ("\n" + s).split("\n# ")[1:]:
    h, _, body = blk.partition("\n"); sec[h.strip()] = body.strip()
strip = lambda f: re.sub(r"^import .*$", "", re.sub(r"^export\s+", "", open(os.path.join(H, f)).read(), flags=re.M), flags=re.M)   # ページに入れるので export と import を外す
core = strip("scripts/nnarch.mjs"); data = strip("scripts/nndata.mjs")
zoom = open(os.path.join(H, "scripts/svgzoom.js")).read(); fit = open(os.path.join(H, "scripts/fit.js")).read() + _stage(os.path.join(H, "scripts"))

if a.defs:
    pre = {}
    for f in a.defs:
        d = json.load(open(f)); k = re.sub(r"\W+", "_", os.path.splitext(os.path.basename(f))[0]); pre[k] = d
else:
    pre = {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob(os.path.join(H, "presets/*.json")))}
first = next(iter(pre.values()))
deliver = bool(a.defs) and not a.samples
edit = a.edit or a.samples
title = a.title or (first.get("title_ja") if deliver and len(pre) == 1 else None) or ("AI モデルの構造図" if not deliver else "モデルの構造")
hint = a.hint if a.hint is not None else (first.get("desc_ja", "") if deliver and len(pre) == 1 else ("" if deliver else sec["HINT"]))
cap2 = sec["CAP2"].split("論文用")[0].strip() if deliver else sec["CAP2"]   # 成果物では書き出しの案内（作る人向け）を外す

TXT = {"pick": sec["PICK"], "open": sec["OPEN"], "drag": sec["DRAG"], "dragPlate": sec["DRAGPLATE"], "errParse": "定義を読めなかった：", "errLayers": "layers（層の並び）がない"}
CFG = {"edit": edit, "order": list(pre.keys()), "illust": bool(a.illust)}
t = open(os.path.join(H, "templates/page.tpl.html")).read()
out = (t.replace("%%NNDATA%%", data).replace("%%NNARCH%%", core).replace("%%SVGZOOM%%", zoom).replace("%%FIT%%", fit).replace("%%PROPS3D%%", open(os.path.join(H, "scripts/props3d.js"), encoding="utf-8").read().replace('if (typeof module !== "undefined") module.exports = { createProps3D };', ""))
       .replace("%%PRESETS%%", json.dumps(pre, ensure_ascii=False)).replace("%%TXT%%", json.dumps(TXT, ensure_ascii=False)).replace("%%CFG%%", json.dumps(CFG))
       .replace("%%TITLE%%", title).replace("%%HINT%%", hint).replace("%%CAP1%%", sec["CAP1"]).replace("%%CAP2%%", cap2).replace("%%CAP3%%", sec["CAP3"]))
os.makedirs(a.out, exist_ok=True); open(os.path.join(a.out, "index.html"), "w").write(out)
open(os.path.join(a.out, "test.html"), "w").write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + out + "</body></html>")
print("page", len(out) // 1000, "KB", "成果物" if deliver else "見本帳", "モデル:", ", ".join(pre.keys()))
