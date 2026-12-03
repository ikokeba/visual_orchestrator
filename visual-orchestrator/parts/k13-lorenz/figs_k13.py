# 元：/mnt/project-files/famous-papers/physics/make_figs.py（k12 と k13）（2026-12-03 に写した切り出し。元が正。単体では動かない所がある）
#!/usr/bin/env python3
"""物理分野（k=12 Einstein 1905・k=13 Lorenz 1963）の図をすべて作り直す。

使い方:  python3 make_figs.py [出力フォルダ（既定: このファイルの隣の img/）]
- 図 b・c（図 35・36・38・39）は dataplots の作法で matplotlib から描く（乱数の種は 12 に固定）。
- 図 a（図 34・37）と入口の挿絵（k12_s1・k13_s1）は手で書いた SVG（img/*.svg）を playwright（chromium）で PNG に撮る。
- 計算した数値は img/values.json に書き出す（スライドの読み取り・ノートはこの値を写す）。
"""
import json, math, subprocess, sys, textwrap
from pathlib import Path

import numpy as np
from scipy.integrate import solve_ivp

KIT = Path("/mnt/project-files/skill-fixes/work/visual-orchestrator/kit")
sys.path.insert(0, str(KIT / "dataplots"))
import dataplots as dp  # noqa: E402

HERE = Path(__file__).resolve().parent
OUT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE / "img"
OUT.mkdir(parents=True, exist_ok=True)
SEED = 12
DPI = 240                      # 7.2 in × 240 dpi ≈ 1,730 px（幅 1600 px 以上）
plt = dp.setup()
V = {}

# ════════════════════════════════════════════════════════════════════
# k=12 Einstein 1905：水中の微粒子のブラウン運動
# ════════════════════════════════════════════════════════════════════
KB = 1.380649e-23              # ボルツマン定数 [J/K]（SI の定義値）
NA_TRUE = 6.02214076e23        # アボガドロ定数 [1/mol]（SI の定義値）
R_GAS = KB * NA_TRUE           # 気体定数 [J/(mol K)]
A_RAD = 0.5e-6                 # 粒子の半径 [m]（直径 1 µm。Einstein の数値例と同じ大きさ）
T_K = 293.15                   # 温度 [K]（20 °C）
ETA = 1.002e-3                 # 水の粘度 [Pa s]（20 °C）
D_TRUE = KB * T_K / (6 * math.pi * ETA * A_RAD)   # [m²/s]
DT, T_END, N_P = 0.1, 60.0, 2000                   # 時間の刻み [s]・長さ [s]・粒子の数

rng = np.random.default_rng(SEED)
nstep = int(round(T_END / DT))
steps = rng.normal(0.0, math.sqrt(2 * D_TRUE * DT), size=(N_P, nstep, 2))   # 1 軸あたり分散 2DΔt
pos = np.concatenate([np.zeros((N_P, 1, 2)), np.cumsum(steps, axis=1)], axis=1) * 1e6   # [µm]
t12 = np.arange(nstep + 1) * DT
D_um = D_TRUE * 1e12                                                        # [µm²/s]

# 平均二乗変位（2 次元、出発点からの変位。粒子の平均）
lag_idx = np.arange(20, nstep + 1, 20)                  # 2 s ごと
msd = (pos[:, lag_idx, :] ** 2).sum(axis=2).mean(axis=0)
tau = t12[lag_idx]
slope = float(np.sum(tau * msd) / np.sum(tau * tau))     # 原点を通る直線の最小二乗
D_est_um = slope / 4                                    # 2 次元：MSD = 4Dt
D_est = D_est_um * 1e-12
NA_est = R_GAS * T_K / (6 * math.pi * ETA * A_RAD * D_est)
ss_res = float(np.sum((msd - slope * tau) ** 2)); ss_tot = float(np.sum((msd - msd.mean()) ** 2))
V["k12"] = dict(a_um=A_RAD * 1e6, T_K=T_K, eta_mPas=ETA * 1e3, D_true_um2s=D_um, D_est_um2s=D_est_um,
                D_err_pct=100 * (D_est_um - D_um) / D_um, NA_est=NA_est, NA_err_pct=100 * (NA_est - NA_TRUE) / NA_TRUE,
                r2=1 - ss_res / ss_tot, n_particles=N_P, dt_s=DT, t_end_s=T_END, seed=SEED,
                rms_1d_60s_um=math.sqrt(2 * D_um * 60), msd_60_um2=float(msd[-1]))

# 図 35：A 軌跡 3 本、B 30 秒後の x 方向の変位の分布
fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 3.2), gridspec_kw=dict(width_ratios=[1, 1.15]))
styles = [dict(color=dp.INK, ls="-"), dict(color=dp.AUX, ls=(0, (4, 1.5))), dict(color=dp.EST, ls=(0, (1.5, 1.2)))]
pick = [0, 1, 2]
for k, (i, st) in enumerate(zip(pick, styles)):
    a1.plot(pos[i, :, 0], pos[i, :, 1], lw=1.1, **st)
a1.plot([0], [0], marker="o", ms=5, color=dp.INK, ls="None")
a1.set_xlabel("x [µm]"); dp.ylabel_top(a1, "y [µm]")
ys = pos[pick, :, 1]; dp.fit23(a1, ys.ravel(), frac=.8)
xs = pos[pick, :, 0]; lo, hi = xs.min(), xs.max(); pad = (hi - lo) * .1; a1.set_xlim(lo - pad, hi + pad)
dp.panel_label(a1, "A", "粒子 3 個の 60 秒の軌跡")
t_h = 30.0; ih = int(round(t_h / DT))
dx = pos[:, ih, 0]
bins = np.linspace(-15, 15, 31)
a2.hist(dx, bins=bins, density=True, color=dp.HIST, alpha=.55, ec="white", lw=.4, label=f"シミュレーション（{N_P:,} 個）")
xx = np.linspace(-15, 15, 400); var = 2 * D_um * t_h
a2.plot(xx, np.exp(-xx ** 2 / (2 * var)) / np.sqrt(2 * np.pi * var), color=dp.FIT, lw=dp.LW_DATA, label="正規分布（分散 2Dt）")
a2.set_xlabel("30 秒後の x 方向の変位 [µm]"); dp.ylabel_top(a2, "確率密度 [1/µm]")
a2.set_ylim(0, 0.16)
dp.legend_top(a2, ncol=1)
dp.panel_label(a2, "B", "")
V["k12"]["sd_dx30_um"] = float(dx.std()); V["k12"]["sd_dx30_theory_um"] = math.sqrt(var)
dp.finish(fig, "シミュレーションした微粒子の軌跡と変位の分布", no=35)
dp.save(fig, OUT / "k12_fb", dpi=DPI)

# 図 36：MSD と経過時間
fig, ax = plt.subplots(figsize=(7.2, 3.0))
tt = np.linspace(0, T_END, 200)
ax.plot(tt, slope * tt, color=dp.FIT, lw=dp.LW_DATA, label=f"当てはめ（D = {dp.fmt(D_est_um, 3)} µm²/s）")
ax.plot(tt, 4 * D_um * tt, color=dp.BASE, ls=dp.BASE_LS, lw=1.3, label=f"理論 4Dt（D = {dp.fmt(D_um, 3)} µm²/s）")
ax.plot(tau, msd, marker="o", ms=4.5, color=dp.INK, ls="None", label=f"MSD（{N_P:,} 個の平均）")
ax.set_xlabel("経過時間 t [s]"); dp.ylabel_top(ax, "平均二乗変位 MSD [µm²]")
ax.set_xlim(0, T_END + 1); ax.set_ylim(0, max(msd.max(), 4 * D_um * T_END) * 1.5)
dp.legend_top(ax, ncol=1)
dp.finish(fig, "平均二乗変位 MSD と経過時間の比例", no=36)
dp.save(fig, OUT / "k12_fc", dpi=DPI)

# ════════════════════════════════════════════════════════════════════
# k=13 Lorenz 1963：ローレンツ方程式
# ════════════════════════════════════════════════════════════════════
SIG, RHO, BETA = 10.0, 28.0, 8.0 / 3.0
def lorenz(t, s):
    x, y, z = s
    return [SIG * (y - x), x * (RHO - z) - y, x * y - BETA * z]
TOL = dict(method="DOP853", rtol=1e-12, atol=1e-12)

# 図 38：Lorenz の論文と同じ (0, 1, 0) から
t_b = np.linspace(0, 40, 8001)
sol = solve_ivp(lorenz, (0, 40), [0.0, 1.0, 0.0], t_eval=t_b, **TOL)
x_b, y_b, z_b = sol.y
fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 3.2), gridspec_kw=dict(width_ratios=[1.35, 1]))
a1.plot(t_b, x_b, color=dp.INK, lw=1.0)
a1.axhline(0, color=dp.MUTE, lw=dp.LW_ZERO)
a1.set_xlabel("時間 t [無次元]"); dp.ylabel_top(a1, "X [無次元]"); dp.fit23(a1, x_b)
dp.panel_label(a1, "A", "X の時間変化（初期値 (0, 1, 0)）")
t_att = np.linspace(20, 100, 16001)       # 始めの 20 を捨てた 80 の長さ
x_a, _, z_a = solve_ivp(lorenz, (0, 100), [0.0, 1.0, 0.0], t_eval=t_att, **TOL).y
a2.plot(x_a, z_a, color=dp.INK, lw=.35)
cfix = math.sqrt(BETA * (RHO - 1))
a2.plot([cfix, -cfix], [RHO - 1, RHO - 1], marker="+", ms=8, mew=1.6, color=dp.EST, ls="None")
a2.set_xlabel("X [無次元]"); dp.ylabel_top(a2, "Z [無次元]"); dp.fit23(a2, z_a, frac=.8)
dp.panel_label(a2, "B", "X–Z 平面の軌道（t = 20〜100）")
# x の符号が変わる（渦の向きが替わる）回数
flips = int(np.sum(np.diff(np.sign(x_b[t_b >= 1])) != 0))
V["k13"] = dict(sigma=SIG, rho=RHO, beta=BETA, fixed_x=cfix, fixed_z=RHO - 1, flips_0_40=flips)
dp.finish(fig, "ローレンツ方程式の解の時間変化とアトラクター", no=38)
dp.save(fig, OUT / "k13_fb", dpi=DPI)

# 図 39：初期値を 1e-8 だけ変えた 2 本
p0 = solve_ivp(lorenz, (0, 50), [0.0, 1.0, 0.0], **TOL).y[:, -1]       # アトラクターの上の点
EPS = 1e-8
t_c = np.linspace(0, 40, 8001)
s1 = solve_ivp(lorenz, (0, 40), p0, t_eval=t_c, **TOL).y
s2 = solve_ivp(lorenz, (0, 40), p0 + np.array([EPS, 0, 0]), t_eval=t_c, **TOL).y
d = np.linalg.norm(s1 - s2, axis=0); lnd = np.log(d)
i_sep = int(np.argmax(np.abs(s1[0] - s2[0]) > 1.0))                     # x の差が 1 を超える時刻
fit_m = (t_c >= 1) & (d < 1e-1) & (np.arange(len(t_c)) < np.argmax(d > 1e-1))
pp = np.polyfit(t_c[fit_m], lnd[fit_m], 1); lam_pair = float(pp[0])
# Benettin の方法（長い時間で平均した最大リアプノフ指数）
def benettin(p, T=1000.0, tau=1.0, d0=1e-8):
    q = p + np.array([d0, 0, 0]); acc = 0.0; n = int(T / tau)
    for _ in range(n):
        p = solve_ivp(lorenz, (0, tau), p, **TOL).y[:, -1]
        q = solve_ivp(lorenz, (0, tau), q, **TOL).y[:, -1]
        dd = np.linalg.norm(q - p); acc += math.log(dd / d0); q = p + (q - p) * d0 / dd
    return acc / (n * tau)
lam_ben = benettin(p0.copy())
V["k13"].update(p0=[float(v) for v in p0], eps=EPS, t_sep_x1=float(t_c[i_sep]), lam_pair=lam_pair,
                fit_t0=float(t_c[fit_m][0]), fit_t1=float(t_c[fit_m][-1]), lam_benettin=lam_ben,
                benettin_T=1000.0, ln_ratio=float(math.log(1 / EPS)))

fig, (a1, a2) = plt.subplots(2, 1, figsize=(7.2, 4.6), sharex=True)
a1.plot(t_c, s1[0], color=dp.INK, lw=1.2, label="X（もとの初期値）")
a1.plot(t_c, s2[0], color=dp.EST, lw=1.2, label="X（X を 1e−8 だけ変えた初期値）")
a1.axvline(t_c[i_sep], color=dp.BASE, ls=dp.BASE_LS, lw=1.0)
dp.ylabel_top(a1, "X [無次元]"); dp.fit23(a1, np.concatenate([s1[0], s2[0]]))
dp.legend_top(a1, ncol=2)
dp.panel_label(a1, "A", "")
a2.plot(t_c, lnd, color=dp.INK, lw=1.2, label="ln|δ|（2 つの解の差）")
tf = np.array([0, t_c[fit_m][-1] + 4])
a2.plot(tf, np.polyval(pp, tf), color=dp.FIT, ls=(0, (5, 2)), lw=1.4, label=f"直線の当てはめ（傾き λ = {dp.fmt(lam_pair, 2)}）")
a2.axvline(t_c[i_sep], color=dp.BASE, ls=dp.BASE_LS, lw=1.0)
a2.set_xlabel("時間 t [無次元]"); dp.ylabel_top(a2, "差の大きさの自然対数 ln|δ| [−]"); dp.fit23(a2, lnd)
dp.legend_top(a2, ncol=2)
dp.panel_label(a2, "B", "")
a2.set_xlim(0, 40)
dp.finish(fig, "初期値が 1e−8 違う 2 つの解と差の増え方", no=39)
dp.save(fig, OUT / "k13_fc", dpi=DPI)

(OUT / "values.json").write_text(json.dumps(V, ensure_ascii=False, indent=1), encoding="utf-8")
print(json.dumps(V, ensure_ascii=False, indent=1))

# ════════════════════════════════════════════════════════════════════
# 手で書いた SVG を PNG に撮る（playwright・chromium）
# ════════════════════════════════════════════════════════════════════
SHOTS = [("k12_s1", 2, True), ("k13_s1", 2, True), ("k12_fa", 1, False), ("k13_fa", 1, False)]
js = textwrap.dedent("""
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const jobs = JSON.parse(process.argv[1]); const b = await chromium.launch();
  for (const [svg, png, scale, transparent] of jobs) {
    const src = fs.readFileSync(svg, 'utf8');
    const m = src.match(/viewBox="0 0 ([\\d.]+) ([\\d.]+)"/); const w = +m[1], h = +m[2];
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await p.setContent(`<html><body style="margin:0;background:${transparent ? 'transparent' : '#fff'}">${src}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: png, omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
    await p.close();
  }
  await b.close();
})();
""")
jobs = [[str(OUT / f"{n}.svg"), str(OUT / f"{n}.png"), s, tr] for n, s, tr in SHOTS if (OUT / f"{n}.svg").exists()]
if jobs:
    subprocess.run(["node", "-e", js, json.dumps(jobs)], check=True)
    print("撮影:", ", ".join(Path(j[1]).name for j in jobs))
