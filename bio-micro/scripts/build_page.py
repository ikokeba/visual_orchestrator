"""page.tpl.html にデータ・3D・文章を入れて site/index.html を作る。site/ は今いるフォルダに書く。
作業フォルダに page.tpl.html・copy.json などを置けばそれを使い、無ければスキルの templates・scripts・assets の元を使う。

成果物：依頼の題材だけを入れる。  python3 build_page.py --modes face        （finger・wrist・face から選ぶ。1 つなら切り替えを出さない）
見本帳：3 つとも入れる。          python3 build_page.py --samples
"""
import json, os, argparse
def _stage(d):   # 共通の決まり（stage.css・stage.js）を、fit.js のあとに足す
    import json as _j
    return "\n" + open(os.path.join(d, "stage.js"), encoding="utf-8").read() + "\n(function(){const s=document.createElement('style');s.textContent=" + _j.dumps(open(os.path.join(d, "stage.css"), encoding="utf-8").read()) + ";document.head.appendChild(s)})();"
ap = argparse.ArgumentParser(); ap.add_argument("--modes"); ap.add_argument("--title", help="ページの題（既定は見本帳の題）"); ap.add_argument("--samples", action="store_true"); A = ap.parse_args()
if not A.modes and not A.samples: ap.error("成果物なら --modes で題材を渡す（例 --modes face）。見本帳なら --samples")
MODES = ["finger", "wrist", "face"] if A.samples else [m.strip() for m in A.modes.split(",") if m.strip()]
if any(m not in ("finger", "wrist", "face") for m in MODES): ap.error("題材は finger・wrist・face")
_SK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def _f(n, *alt):   # 作業フォルダに置いた版を先に使い、無ければスキルの中の元を使う（どこからでも作れる）
    for c in (n,) + tuple(os.path.join(_SK, a) for a in alt):
        if os.path.exists(c): return c
    raise SystemExit(f"{n} が見つからない（作業フォルダにも、スキルの {', '.join(alt)} にも無い）")
t = open(_f("page.tpl.html", "templates/page.tpl.html")).read(); C = json.load(open(_f("copy.json", "scripts/copy.json")))
out = t.replace("%%MICRO3D%%", open(_f("micro3d.js", "scripts/micro3d.js")).read().replace("%%SCENE%%", open(_f("../cg/scene.json", "assets/scene.json")).read()).replace("%%VIZ%%", open(_f("viz_traces.json", "assets/viz_traces.json")).read())).replace("%%SVGZOOM%%", open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "svgzoom.js")).read()).replace("%%HB%%", open(_f("hb.js", "scripts/hb.js")).read().replace("%%HBTXT%%", json.dumps(C["hb"], ensure_ascii=False))).replace("%%DATA%%", open(_f("data.json", "assets/data.json")).read()).replace("%%TOUR%%", json.dumps(C["tour"], ensure_ascii=False)).replace("%%MODES%%", json.dumps(MODES)).replace("%%FIT%%", open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fit.js")).read() + _stage(os.path.dirname(os.path.abspath(__file__))))
for k in ("CAPF", "CAPR", "CAPW", "CAPM", "CAPS"): out = out.replace(f"%%{k}%%", C[k])
import os, re as _re
os.makedirs("site", exist_ok=True)
if A.title:
    out = _re.sub(r'(<h1 id="t">)[^<]*(</h1>)', lambda m: m.group(1) + A.title + m.group(2), out, count=1); out = _re.sub(r"<title>[^<]*</title>", "<title>" + A.title + "</title>", out, count=1)
open("site/index.html", "w").write(out)
open("site/test.html", "w").write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + out + '</body></html>')
print("page", round(len(out) / 1e3), "KB")
