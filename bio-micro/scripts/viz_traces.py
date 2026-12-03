"""絵に描く光子の道（吸収 0 で走らせた道）。届いたもの・脇へ出たもの・中で長くさまようものを混ぜて選ぶ。
吸収はページで、道に沿った部位ごとの μa から決める（吸い込まれる場所も道の上で選ぶ）。
出力 viz_<kind>.json：色ごとに [{pts:[[x,y,z]...], reg:[部位番号...], det, esc}]"""
import numpy as np, json, mc
rng = np.random.default_rng(21)
def region_of(kind, P):
    if kind == "face":
        _, reg, _ = mc.face_geom(530)
    else:
        _, reg, _ = mc.finger_geom(660)
    return reg(P)
def dec(t, n=80):
    if len(t) <= n: return t
    idx = np.unique(np.linspace(0, len(t) - 1, n).round().astype(int)); return t[idx]
out = {}
for kind, wls, N, cap in (("finger", [660, 940], 600, 70.0), ("face", [470, 530, 620], 500, 12.0)):
    out[kind] = {}
    for wl in wls:
        mc.rng = np.random.default_rng(wl)
        tr = mc.run(kind, wl, N, keep_paths=N, cap=cap, all_traces=True)
        det = [t for t in tr if t[1]]; other = [t for t in tr if not t[1]]
        f = np.load(f"mc_{kind}_{wl}.npz"); more = [f[k] for k in f.files if k.startswith("tr")]
        more.sort(key=lambda t: np.sum(np.linalg.norm(np.diff(t, axis=0), axis=1)))
        pick = []
        if kind == "finger":
            pick += [(t, True, True) for t in more[:6]]
            rng.shuffle(other); pick += other[:12]
        else:
            rng.shuffle(det); rng.shuffle(other); pick += det[:12] + other[:4]
        res = []
        for t, d, e in pick:
            t = dec(np.asarray(t)); r = region_of(kind, t)
            res.append({"pts": np.round(t, 3).tolist(), "reg": r.tolist(), "det": d, "esc": e})
        out[kind][str(wl)] = res
        print(kind, wl, "picked", len(res), "det in random", len(det), "/", N)
json.dump(out, open("viz_traces.json", "w"), separators=(",", ":"))
