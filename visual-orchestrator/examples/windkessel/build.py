import json, re, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); KIT = os.environ.get("MATHPLOT", os.path.join(HERE, "../../kit/mathplot.js"))
s = open(os.path.join(HERE, "copy.md")).read(); sec = {}
for blk in ("\n" + s).split("\n# ")[1:]:
    h, _, body = blk.partition("\n"); sec[h.strip()] = body.strip()
def rows(t): return [[p.strip() for p in l[2:].split(" | ")] for l in t.splitlines() if l.startswith("- ")]
tour = []
for l in sec["TOUR"].splitlines():
    m = re.match(r"\d+\.\s*(\S+)\s*\|\s*(.*)", l)
    if m:
        parts = [p.strip() for p in m.group(2).split(" | ")]; tour.append([m.group(1), parts[0], parts[1] if len(parts) > 1 else ""])
TXT = {"note": sec["NOTE"], "eqHead": {m: sec[f"EQ{m}HEAD"] for m in (2, 3, 4)}, "eq": {m: rows(sec[f"EQ{m}"]) for m in (2, 3, 4)}, "tour": tour}
kit = re.sub(r"^export\s+", "", open(KIT).read(), flags=re.M)
t = open(os.path.join(HERE, "page.tpl.html")).read()
out = t.replace("%%MATHPLOT%%", kit).replace("%%SVGZOOM%%", open(os.environ.get("SVGZOOM", os.path.join(HERE, "../../kit/svgzoom.js"))).read()).replace("%%TXT%%", json.dumps(TXT, ensure_ascii=False))
for k in ("HINT", "CAP1", "CAP2", "SRC"): out = out.replace(f"%%{k}%%", sec[k])
os.makedirs(os.path.join(HERE, "site"), exist_ok=True); open(os.path.join(HERE, "site/index.html"), "w").write(out)
open(os.path.join(HERE, "site/test.html"), "w").write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + out + "</body></html>")
print("page", len(out) // 1000, "KB")
