"""v5 の試作：s01654（中央の例）をシミュレータで作り直したデータから、実データの図を描く。
使い方：python3 make_figs.py <シミュレータの出力> <図の出力> [cases.csv] [subject_errors.csv]"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

KIT = Path(__file__).resolve().parent.parent / "kit" / "dataplots"
sys.path.insert(0, str(KIT))
import dataplots as dp  # noqa: E402

sim, out = Path(sys.argv[1]), Path(sys.argv[2])
cases_csv = Path(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3] else None
err_csv = Path(sys.argv[4]) if len(sys.argv) > 4 and sys.argv[4] else None
dp.setup(["/root/.fonts/NotoSansJP-400.ttf", "/root/.fonts/NotoSansJP-700.ttf"])

cols = json.load(open(sim / "signals_250hz.columns.json"))["columns"]
S = pd.DataFrame(np.load(sim / "signals_250hz.npy"), columns=cols)
t = S.t.values
SRC = "bp-simulator 0.6.0 で s01654（v5 の種 5、グループ E、54.9 歳・女性）を作り直した値"
bands_info = []

# ① こめかみの動脈の断面積（P2 の入力の理想の版）を安静の 10 秒
m = (t >= 30) & (t < 40)
y = S.temple_art.values[m]; tt = t[m] - 30
feet = dp.beat_feet(tt, y)
fig = dp.fig_raw(tt, y, marks=feet, title="① こめかみの動脈の断面積：s01654・安静の 10 秒", ylabel="断面積 [mm²]",
                 xlabel="時間 [s]（記録の 30〜40 s）")
dp.save(fig, out / "f1_raw")
bands_info.append(("f1_raw", dp.source_band(SRC, "1 人・10 s・250 Hz", "観測の雑音を掛ける前の理想の入力", sim=True)))

# ② 上腕（カフの位置）の拍ごとの SBP・DBP と、カフの読み
p = S.brachial_cuff.values
feet_all = dp.beat_feet(t, S.root.values)
sbp, dbp, tb = [], [], []
for a, b in zip(feet_all[:-1], feet_all[1:]):
    seg = p[a:b]; sbp.append(seg.max()); dbp.append(seg.min()); tb.append(t[a])
tb, sbp, dbp = map(np.array, (tb, sbp, dbp))
cuff = pd.read_csv(sim / "cuffs.csv")
fig = dp.fig_course({"SBP": (tb, sbp, dp.EST), "DBP": (tb, dbp, dp.AUX)},
                    bands=[(70, 130, "膝伸展（強さ 0.48）"), (142.6, 157.6, "いきみ")],
                    points={"カフの読み（SBP）": (cuff.t.values, cuff.SBP_mmHg.values)},
                    title="② 課題中の上腕の血圧：s01654・基本テスト（1 本目）", ylabel="上腕の圧 [mmHg]")
dp.save(fig, out / "f2_course")
rest = sbp[tb < 70].mean(); task = sbp[(tb > 100) & (tb < 130)].mean()
bands_info.append(("f2_course", dp.source_band(SRC, f"{len(tb)} 拍", f"安静 SBP {rest:.0f} → 膝伸展の後半 {task:.0f} mmHg", sim=True)))
np.savetxt(out / "beats_brachial.csv", np.c_[tb, sbp, dbp], delimiter=",", header="t,sbp,dbp", comments="", fmt="%.3f")

# ③ 1 拍（安静の 35 s 付近）を切り出して当てはめ
ft = dp.beat_feet(t, S.temple_art.values)
k = int(np.searchsorted(t[ft], 35.0))
a, b = ft[k], ft[k + 1]
yb = S.temple_art.values[a:b]; tb1 = t[a:b] - t[a]
base = np.linspace(yb[0], yb[-1], len(yb)); yb = yb - base
fig, fit = dp.fig_beat_fit(tb1, yb, n=3, title="③ 1 拍の当てはめ：s01654・35 s の拍", ylabel="断面積の変化 [mm²]", unit="mm²")
dp.save(fig, out / "f3_beatfit")
bands_info.append(("f3_beatfit", dp.source_band(SRC, "1 拍", "基線（拍の頭と終わりを結ぶ直線）を引いてから当てはめ", sim=True)))

# ④ 大動脈根と上腕の圧の波形（推定が届いたら推定と重ねる。届くまでは 2 部位の真値）
m = (t >= 30) & (t < 33)
fig = dp.fig_overlay(t[m] - 30, S.root.values[m], S.brachial_cuff.values[m], title="④ 圧の波形：大動脈の根元と上腕（s01654・3 秒）",
                     labels=("大動脈の根元", "上腕", ""), stats=False, ylabel="圧 [mmHg]", xlabel="時間 [s]（記録の 30〜33 s）")
dp.save(fig, out / "f4_waves_true")
bands_info.append(("f4_waves_true", dp.source_band(SRC, "1 人・3 s", "どちらもシミュレーションの真値", sim=True)))

# ⑤ 基準線（1 回目のカフの読みを出し続ける P0-カフ）と真値
c0 = float(cuff.SBP_mmHg.values[0]); after = tb >= cuff.t.values[0]
fig = dp.fig_cases([{"title": "s01654（中央の例）：真値と P0-カフ（1 回目のカフの読みを出し続ける）", "t": tb[after], "true": sbp[after],
                     "est": np.full(after.sum(), c0)}], est_label="P0-カフ", bands=[(70, 130, "膝伸展")], ylabel="上腕 SBP [mmHg]")
dp.save(fig, out / "f5_baseline")
bands_info.append(("f5_baseline", dp.source_band(SRC, f"{after.sum()} 拍", "推定は較正の基準線 P0-カフ", sim=True)))

# ④⑤⑥ の AI の推定（PC から書き出した CSV があれば）
if cases_csv and cases_csv.exists():
    C = pd.read_csv(cases_csv)
    print("cases.csv の列：", list(C.columns))
if err_csv and err_csv.exists():
    E = pd.read_csv(err_csv)
    print("subject_errors.csv の列：", list(E.columns))

json.dump(dict(bands_info), open(out / "source_bands.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps({"fit": fit, "rest_sbp": rest, "task_sbp": task, "n_beats": len(tb)}, ensure_ascii=False))
