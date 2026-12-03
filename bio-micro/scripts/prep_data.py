"""mc_*.npz と吸収スペクトルから、ページの data.json を作る。"""
import numpy as np, json, glob
import skinoptics.absorption_coefficient as A
P = json.load(open("params.json")); rng = np.random.default_rng(3)
D = "/usr/local/lib/python3.13/site-packages/skinoptics/datasets/optical_properties/"
pr = np.loadtxt(D + "ext_and_molarext_oxy_and_deo_Prahl.txt", skiprows=1)
def eps(wl): return float(np.interp(wl, pr[:, 0], pr[:, 1])), float(np.interp(wl, pr[:, 0], pr[:, 2]))
def mel(wl): return float(A.mua_mel_Jacques(wl))          # /mm（メラノソーム）
def base(wl): return float(A.mua_baseline(wl))            # /mm（血のない皮膚）
def wat(wl): return float(A.mua_wat_Hale(wl)) if hasattr(A, "mua_wat_Hale") else 0.0
out = {"params": P, "spectra": {"wl": list(range(450, 1001, 5))}, "mc": {}}
S = out["spectra"]; S["hbo2"] = [eps(w)[0] for w in S["wl"]]; S["hb"] = [eps(w)[1] for w in S["wl"]]; S["mel"] = [mel(w) for w in S["wl"]]
for kind in ("face", "finger"):
    M = {}
    for wl in P[kind]["wl"]:
        f = np.load(f"mc_{kind}_{wl}.npz"); L = f["L"]; n = len(L); k = min(n, 2500 if kind == "face" else 3000)
        sel = rng.choice(n, k, replace=False)
        trs = [f[x] for x in f.files if x.startswith("tr")]
        # 描く道：長すぎないもの、点を間引く
        good = sorted([t for t in trs if 4 < len(t)], key=lambda t: np.sum(np.linalg.norm(np.diff(t, axis=0), axis=1)))
        if kind == "face": good = [t for t in good if 0.5 < np.sum(np.linalg.norm(np.diff(t, axis=0), axis=1)) < 15]
        good = good[:40] if kind == "face" else good[:8]
        tr2 = []
        for t in good:
            idx = np.linspace(0, len(t) - 1, min(len(t), 70)).round().astype(int); tr2.append(np.round(t[idx][:, [0, 2]], 3).tolist())
        e = eps(wl)
        M[str(wl)] = {"frac": n / float(f["N"]), "w": float(n / float(f["N"]) / k), "L": np.round(L[sel], 3).tolist(), "depth": np.round(f["depth"][sel], 3).tolist(),
                      "traces": tr2, "eps": e, "mel": mel(wl), "base": base(wl), "wat": wat(wl)}
    out["mc"][kind] = M
# 手首の反射型 PPG：顔と同じ皮膚の計算から、出口が LED から 0.5〜4.5 mm の光子を使う（間隔 ρ で選ぶ）
W = {}
for wl in (530, 650):
    f = np.load(f"mc_face_{wl}.npz"); r = np.hypot(f["exitp"][:, 0], f["exitp"][:, 1]); m = np.where((r > .5) & (r < 4.5))[0]
    sel = rng.choice(m, min(len(m), 6000), replace=False); e = eps(wl)
    W[str(wl)] = {"L": np.round(f["L"][sel], 3).tolist(), "depth": np.round(f["depth"][sel], 3).tolist(), "rho": np.round(r[sel], 3).tolist(),
                  "w": 1.0 / len(sel), "eps": e, "mel": mel(wl), "base": base(wl), "wat": wat(wl), "traces": []}
out["mc"]["wrist"] = W
names = {"face": [n for n, *_ in P["face"]["layers"]], "wrist": [n for n, *_ in P["face"]["layers"]], "finger": ["epidermis", "dermis", "subcutis", "bone", "artery", "art_ring"]}
out["names"] = names
s = json.dumps(out, separators=(",", ":")); open("data.json", "w").write(s); print("data.json", round(len(s) / 1e6, 2), "MB")
pass
