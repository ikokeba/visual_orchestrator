"""手首の反射型 PPG（緑）の絵に描く光子の道。LED と受光部の間隔は 2 mm で描く。
顔と同じ皮膚の層（mc.face_geom）で走らせ、受光部の近く（間隔 1.6〜2.4 mm）に出た道を、出口が +x の向きに来るよう回して使う。"""
import numpy as np, json, mc
rng = np.random.default_rng(31); out = json.load(open("viz_traces.json")); out.pop("wrist", None)
def region_of(P): _, reg, _ = mc.face_geom(530); return reg(P)
def dec(t, n=80):
    if len(t) <= n: return t
    return t[np.unique(np.linspace(0, len(t) - 1, n).round().astype(int))]
out["wrist"] = {}
for wl in (530, 650):
    mc.rng = np.random.default_rng(wl + 5); tr = mc.run("face", wl, 2500, keep_paths=2500, cap=14.0, all_traces=True)
    near, other = [], []
    for t, det, esc in tr:
        t = np.asarray(t)
        if esc and len(t) > 3:
            e = t[-1]; r = np.hypot(e[0], e[1])
            if 1.6 < r < 2.4:
                a = -np.arctan2(e[1], e[0]); c, s = np.cos(a), np.sin(a); t = t.copy(); x, y = t[:, 0].copy(), t[:, 1].copy(); t[:, 0] = c * x - s * y; t[:, 1] = s * x + c * y
                near.append(t); continue
        other.append((t, esc))
    near.sort(key=lambda t: np.sum(np.linalg.norm(np.diff(t, axis=0), axis=1)))   # 届いた光子の例：道の短いものから
    rng.shuffle(other); res = []
    for t in near[:9]: t = dec(t); res.append({"pts": np.round(t, 3).tolist(), "reg": region_of(t).tolist(), "det": True, "esc": True})
    for t, e in other[:8]: t = dec(np.asarray(t)); res.append({"pts": np.round(t, 3).tolist(), "reg": region_of(t).tolist(), "det": False, "esc": bool(e)})
    out["wrist"][str(wl)] = res; print(wl, "near", len(near), "picked", len(res))
json.dump(out, open("viz_traces.json", "w"), separators=(",", ":"))
