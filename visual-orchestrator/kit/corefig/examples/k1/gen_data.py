#!/usr/bin/env python3
"""k1（Pan & Tompkins 1985）の核の図の数値を作る。合成心電図 ECGSYN（心拍数 72・60 秒・200 Hz）に雑音（k=1）を足し、
Pan–Tompkins の 4 段と単純なしきい値で鼓動を数える。計算の中身は parts/k1-pan-tompkins/figs_k1.py の関数をそのまま使う。
使い方：python3 gen_data.py [出力フォルダ]  → stack.json（stackplot.py に渡す段の波形）・numbers.json（数えた結果）
数えた結果が見本の値（70 拍、本法 見逃し 0・誤検出 0、単純なしきい値 見逃し 1・誤検出 22）と違えば止まる。"""
import json, pathlib, sys
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
VO = HERE.parents[3]                                   # visual-orchestrator
sys.path.insert(0, str(VO / "kit" / "dataplots"))      # figs_k1.py が読む dataplots を先に見つけさせる
sys.path.insert(0, str(VO / "parts" / "k1-pan-tompkins"))
from figs_k1 import ecgsyn, ecg_noise, pan_tompkins, fixed_threshold, score  # noqa: E402

SEED, FS, T0, WIN = 20261202, 200, 2.0, 5.0
EXPECT = {"beats": 70, "pt": [70, 0, 0], "fx": [69, 1, 22]}
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else HERE / "work"); out.mkdir(parents=True, exist_ok=True)

rng = np.random.default_rng(SEED)
t, ecg, rt = ecgsyn(60, hr=72, fs=FS, rng=rng)
x = ecg + ecg_noise(t, 1.0, rng)
r = pan_tompkins(x, FS)
fx = fixed_threshold(x, FS)
span = (1.0, t[-1] - 1.0)
pt_, fx_ = score(rt, t[r["R"]], span=span), score(rt, t[fx], span=span)
beats = int(((rt >= span[0]) & (rt <= span[1])).sum())
got = {"beats": beats, "pt": list(pt_), "fx": list(fx_)}
print("数えた結果：", got)
if got != EXPECT:
    sys.exit(f"見本の値と違う：{got} ≠ {EXPECT}（乱数の種・雑音・関数を変えていないか確かめる）")

a, b = int(T0 * FS), int((T0 + WIN) * FS)
sl = slice(a, b)
rel = lambda i: round(float(t[i] - T0), 4)
inwin = lambda idx: [int(i) for i in idx if a <= i < b]
fx_fp = [i for i in inwin(fx) if np.min(np.abs(rt - t[i])) > 0.075]   # 単純なしきい値が鼓動と数えた雑音
R, Q = inwin(r["R"]), inwin(r["qrs"])
y = lambda k: [round(float(v), 5) for v in r[k][sl]]
raw = [round(float(v), 5) for v in x[sl]]
mwi = r["mwi"][sl]
qb = Q[2] if len(Q) > 2 else Q[0]
stack = {
    "x": {"start": 0, "step": 1 / FS, "n": b - a}, "xlim": [0, WIN], "xticks": list(range(int(WIN) + 1)), "xlabel": "時間 [s]",
    "vlines": [rel(i) for i in R],
    "rows": [
        {"id": "r0", "y": raw, "role": "aux", "height": {"wide": 150, "narrow": 130},
         "marks": [{"x": rel(i), "y": float(x[i]), "kind": "o", "role": "est"} for i in R] +
                  [{"x": rel(i), "y": float(x[i]), "kind": "x", "role": "mute"} for i in fx_fp]},
        {"id": "r1", "y": y("bp"), "ghost": raw, "height": {"wide": 130, "narrow": 116}},
        {"id": "r2", "y": y("der"), "height": {"wide": 130, "narrow": 116}},
        {"id": "r3", "y": y("sq"), "fill": True, "height": {"wide": 120, "narrow": 108}},
        {"id": "r4", "y": [round(float(v), 5) for v in mwi], "fill": True, "height": {"wide": 176, "narrow": 150},
         "line2": {"y": [round(float(v), 5) for v in r["thr1"][sl]], "role": "est", "dash": True},
         "marks": [{"x": rel(i), "y": float(r["mwi"][i]), "kind": "o", "role": "est"} for i in Q],
         "bracket": {"x0": rel(qb) - 0.075, "x1": rel(qb) + 0.075, "y": float(mwi.max()) * 0.5, "text": "窓 150 ms"}},
    ],
}
json.dump(stack, open(out / "stack.json", "w"), ensure_ascii=False)
json.dump({**got, "seed": SEED, "window_s": [T0, T0 + WIN], "fx_fp_in_window": len(fx_fp)}, open(out / "numbers.json", "w"), ensure_ascii=False, indent=1)
print("書いた：", out / "stack.json", out / "numbers.json")
