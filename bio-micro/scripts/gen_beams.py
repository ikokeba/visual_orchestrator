"""ページ（micro3d.js の fate と rebuildBeams）と同じ決め方で、Blender 用の光子の線を書き出す。
出力 beams_<kind>.json：[{wl, pts:[[x,y,z]...] (z 上の場面座標), outcome, cause}]。outcome は hbo2/hb/mel/tis/back/side"""
import json, math, sys
D = json.load(open("data.json")); VIZ = json.load(open("viz_traces.json")); P = D["params"]
LN10 = math.log(10); CHB = 150 / 64500
COMP = {"finger": {"epidermis": dict(b=0, a=0, w=.6, mel=1, base=1), "dermis": dict(b=.03, a=.3, w=.65, base=1), "subcutis": dict(b=.03, a=.3, w=.3, base=.5),
                   "bone": dict(b=.02, a=.3, w=.3, base=1), "artery": dict(b=1, a=1, w=0, base=0), "art_ring": dict(b=.03, a=.3, w=.3, base=.5)},
        "face": {"epidermis": dict(b=0, a=0, w=.6, mel=1, base=1), "papillary": dict(b=.04, a=.4, w=.65, base=1), "reticular": dict(b=.008, a=.4, w=.65, base=1),
                 "subcutis": dict(b=.01, a=.3, w=.2, base=.5), "muscle": dict(b=.05, a=.3, w=.75, base=1)}}
FACE = {"light": [-1.0, -1.35, 1.0], "cam": [1.15, -1.45, 1.05], "entry": {"B": [-.75, -.3], "G": [0, -.1], "R": [.75, .15]}}
def jhash(i):  # JS: x=sin(i*127.1+311.7)*43758.5453; x-floor(x)
    x = math.sin(i * 127.1 + 311.7) * 43758.5453; return x - math.floor(x)
def parts(kind, wl, name, Sa, fmel):
    m = D["mc"][kind][wl]; c = COMP[kind][name]; Sv = max(.2, Sa - .25); C = LN10 * CHB / 10
    ox = lambda S: C * S * m["eps"][0]; de = lambda S: C * (1 - S) * m["eps"][1]
    return {"hbo2": c["b"] * (c["a"] * ox(Sa) + (1 - c["a"]) * ox(Sv)), "hb": c["b"] * (c["a"] * de(Sa) + (1 - c["a"]) * de(Sv)),
            "mel": fmel * m["mel"] if c.get("mel") else 0, "tis": c["w"] * m["wat"] + (1 - c["b"]) * c["base"] * m["base"]}
def fate(kind, wl, tr, seed, Sa, fmel):
    names = D["names"][kind]; ps = [parts(kind, wl, n, Sa, fmel) for n in names]; tot = [sum(p.values()) for p in ps]
    Pt = tr["pts"]; tau = [0.0]
    for i in range(1, len(Pt)): tau.append(tau[-1] + math.dist(Pt[i], Pt[i - 1]) * tot[tr["reg"][i]])
    T = tau[-1]; ts = -math.log(max(1e-9, jhash(seed)))
    if ts >= T and not tr["esc"]: ts = jhash(seed + 7) * T
    if ts >= T: return dict(abs=False, k=len(Pt) - 1, f=1)
    k = 1
    while k < len(tau) - 1 and tau[k] < ts: k += 1
    f = (ts - tau[k - 1]) / max(1e-9, tau[k] - tau[k - 1]); p = ps[tr["reg"][k]]; v = jhash(seed + 3) * tot[tr["reg"][k]]; cause = "tis"
    for key in ("hbo2", "hb", "mel", "tis"):
        if v < p[key]: cause = key; break
        v -= p[key]
    return dict(abs=True, k=k, f=f, cause=cause)
def build(kind, Sa=.97, mel=.02):
    wls = ["470", "530", "620"] if kind == "face" else ["660", "940"]; CH = {"470": "B", "530": "G", "620": "R"}; R = P["finger"]["R"]; out = []
    for wi, wl in enumerate(wls):
        for i, tr in enumerate(VIZ[kind][wl]):
            seed = wi * 1000 + i * 7 + 1; F = fate(kind, wl, tr, seed, Sa if kind == "finger" else .97, mel)
            if kind == "face":
                ex, ey = FACE["entry"][CH[wl]]; jx = (jhash(seed + 11) - .5) * .35; jy = (jhash(seed + 13) - .5) * .35
                pts = [[min(1.34, max(-1.34, p[0] + ex + jx)), min(.89, max(-.89, p[1] + ey + jy)), max(-1.99, -max(0, p[2]))] for p in tr["pts"]]; src = FACE["light"]
            else:
                jx = (jhash(seed + 11) - .5) * .8; pts = [[p[0] + jx, p[1], p[2]] for p in tr["pts"]]; src = [-1 if wl == "660" else 1, 0, R + .5]
            cut = pts[:F["k"]]
            if F["abs"]:
                a, b = pts[F["k"] - 1], pts[F["k"]]; cut.append([a[j] + (b[j] - a[j]) * F["f"] for j in range(3)])
            else: cut.append(pts[-1])
            V = [src] + cut
            if F["abs"]: oc = F["cause"]
            elif kind == "face": oc = "back"; e = V[-1]; V.append([e[j] + (FACE["cam"][j] - e[j]) * .97 for j in range(3)])
            elif tr["det"]: oc = "back"; V.append([V[-1][0] * .3, 0, -R - .1])
            else:
                oc = "side"; e = V[-1]; n = math.hypot(e[0], e[2]) or 1; V.append([e[0] + e[0] / n * 4, e[1], e[2] + e[2] / n * 4])
            out.append({"wl": wl, "pts": [[round(x, 4) for x in p] for p in V], "outcome": oc, "ph": jhash(seed + 5)})
    return out
if __name__ == "__main__":
    for kind in ("face", "finger"):
        b = build(kind); json.dump(b, open(f"../cg/beams_{kind}.json", "w"))
        from collections import Counter; print(kind, Counter((x["wl"], x["outcome"]) for x in b))
