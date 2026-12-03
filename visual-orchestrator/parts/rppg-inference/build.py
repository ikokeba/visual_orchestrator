"""page.tpl.html に rppg.mjs・重み・nndata.mjs・nnarch.mjs・数式とグラフのキット・svgzoom.js・文章（copy.md）を入れて site/index.html を作る。"""
import json, re, os
H = os.path.dirname(os.path.abspath(__file__)); NN = os.path.join(H, "../..")
KIT = os.environ.get("MATHPLOT", os.path.join(NN, "../visual-orchestrator/kit/mathplot.js"))
if not os.path.exists(KIT): KIT = "/home/claude/vkit/mathplot.js"
strip = lambda f: re.sub(r"^import .*$", "", re.sub(r"^export\s+", "", open(f).read(), flags=re.M), flags=re.M)
s = open(os.path.join(H, "copy.md")).read(); sec = {}
for blk in ("\n" + s).split("\n# ")[1:]:
    h, _, body = blk.partition("\n"); sec[h.strip()] = body.strip()
tour = []
for line in sec["TOUR"].splitlines():
    m = re.match(r"\d+\.\s*(\w+)\s*\|\s*(.*?)\s*\|\s*(\w*)\s*$", line)
    if m: tour.append({"key": m[1], "text": m[2], "action": m[3]})
w = json.load(open(os.path.join(H, "weights.json"))); w1 = json.load(open(os.path.join(H, "weights_1ch.json")))
TXT = {"tour": tour, "cap2": sec["CAP2"], "cap2g": sec["CAP2G"]}
t = open(os.path.join(H, "page.tpl.html")).read()
rep = {"%%RPPG%%": strip(os.path.join(H, "rppg.mjs")), "%%NNDATA%%": strip(os.path.join(NN, "scripts/nndata.mjs")), "%%NNARCH%%": strip(os.path.join(NN, "scripts/nnarch.mjs")),
       "%%MATHPLOT%%": strip(KIT), "%%SVGZOOM%%": open(os.path.join(NN, "scripts/svgzoom.js")).read(), "%%WEIGHTS%%": json.dumps(w, separators=(",", ":")), "%%WEIGHTS1%%": json.dumps(w1, separators=(",", ":")), "%%TXT%%": json.dumps(TXT, ensure_ascii=False)}
for k, v in rep.items(): t = t.replace(k, v)
for k in ("HINT", "NOTE_FACE", "NOTE_TRACE", "NOTE_MAP", "NOTE_NET", "CAP1", "CAP2"): t = t.replace(f"%%{k}%%", sec[k])
os.makedirs(os.path.join(H, "site"), exist_ok=True); open(os.path.join(H, "site/index.html"), "w").write(t)
open(os.path.join(H, "site/test.html"), "w").write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + t + "</body></html>")
print("page", len(t) // 1000, "KB")
