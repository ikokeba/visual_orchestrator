# 元：/mnt/project-files/famous-papers/robot/make_figs.py L1-183（kf_sim・k8_fa/fb/fc）（2026-12-03 に写した切り出し。元が正。単体では動かない所がある）
#!/usr/bin/env python3
"""ロボット・制御（k=8 Kalman 1960・k=9 Durrant-Whyte & Bailey 2006）の図 a・b・c をすべて作り直す。

  python3 make_figs.py            # このファイルの隣の img/ に k8_fa.png … k9_fc.png（と SVG）を書く
  python3 make_figs.py --out DIR  # 別の場所に書く

乱数の種：k=8 は SEED_KF、k=9 は SEED_SLAM（下に固定）。numpy・matplotlib・scipy だけを使う。
挿絵（k*_s1）は img/k*_s1.svg を playwright で撮る（shoot_svg.js）。
"""
import argparse
import sys
from pathlib import Path

import numpy as np

KIT = Path("/mnt/project-files/skill-fixes/work/visual-orchestrator/kit")
sys.path.insert(0, str(KIT / "dataplots"))
import dataplots as dp  # noqa: E402

plt = dp.setup()
from matplotlib.patches import Ellipse, FancyBboxPatch, FancyArrowPatch, Rectangle  # noqa: E402

INK, MUTE, EST, AUX, FIT, BAND = dp.INK, dp.MUTE, dp.EST, dp.AUX, dp.FIT, dp.BAND
GRAY, LIGHT = "#5b6370", "#e9edf3"
DPI = 240  # 7.2 in × 240 = 1728 px（1600 px 以上）

SEED_KF = 8
SEED_SLAM = 9


# ════════════════════════════════════════════════════════════
# k=8 カルマンフィルタ：等速で走る車の位置を、雑音の多い GPS で推定する
# ════════════════════════════════════════════════════════════
KF = dict(dt=1.0, n=120, v0=8.0, sig_a=0.3, sig_z=5.0, P0=(25.0, 25.0))


def kf_sim(seed=SEED_KF, **kw):
    p = {**KF, **kw}
    rng = np.random.default_rng(seed)
    dt, n = p["dt"], p["n"]
    F = np.array([[1, dt], [0, 1]])
    G = np.array([dt * dt / 2, dt])
    Q = p["sig_a"] ** 2 * np.outer(G, G)
    H = np.array([[1.0, 0.0]])
    R = np.array([[p["sig_z"] ** 2]])
    # 真値（加速度に小さな雑音のある等速運動）と観測
    x = np.zeros((n, 2)); x[0] = [0.0, p["v0"]]
    for k in range(1, n):
        x[k] = F @ x[k - 1] + G * rng.normal(0, p["sig_a"])
    z = x[:, 0] + rng.normal(0, p["sig_z"], n)
    # フィルタ
    xe = np.zeros((n, 2)); Pe = np.zeros((n, 2, 2))
    xp_all = np.zeros((n, 2)); Pp_all = np.zeros((n, 2, 2)); K_all = np.zeros(n)
    xh = np.array([z[0], 0.0]); P = np.diag(p["P0"])
    xh0, P0 = xh.copy(), P.copy()
    for k in range(n):
        if k > 0:
            xh = F @ xh; P = F @ P @ F.T + Q          # 予測
        xp_all[k] = xh; Pp_all[k] = P
        S = H @ P @ H.T + R; K = P @ H.T @ np.linalg.inv(S)
        xh = xh + (K @ (z[k] - H @ xh)).ravel()       # 更新
        P = (np.eye(2) - K @ H) @ P
        xe[k] = xh; Pe[k] = P; K_all[k] = K[0, 0]
    return dict(p=p, t=np.arange(n) * dt, x=x, z=z, xe=xe, Pe=Pe, xp=xp_all, Pp=Pp_all, K=K_all, xh0=xh0, P0=P0)


def rmse(e):
    return float(np.sqrt(np.mean(np.asarray(e) ** 2)))


def box(ax, x, y, w, h, text, ec=INK, fc="white", lw=1.4, fs=11, bold=False, color=INK):
    ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h, boxstyle="round,pad=0.02,rounding_size=0.06",
                                ec=ec, fc=fc, lw=lw))
    ax.text(x, y, text, ha="center", va="center", fontsize=fs, color=color, fontweight="bold" if bold else "normal",
            linespacing=1.5)


def arrow(ax, a, b, color=INK, lw=1.6, rad=0.0, ls="-"):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=14, color=color, lw=lw,
                                 connectionstyle=f"arc3,rad={rad}", linestyle=ls, shrinkA=2, shrinkB=2))


def k8_fa(out):
    """図 22：2 つの不確かな情報（運動のモデルと観測）を、分散で重みを付けて混ぜる考え方。"""
    fig, ax = plt.subplots(figsize=(7.2, 3.3))
    ax.set_xlim(0, 10); ax.set_ylim(0.15, 5.1); ax.axis("off")
    box(ax, 1.55, 3.55, 2.7, 1.25, "運動のモデル\n$x_k = F x_{k-1} + w_k$", ec=AUX)
    ax.text(1.55, 2.82, "先を言えるが、ずれが積もる", ha="center", va="top", fontsize=9.5, color=MUTE)
    box(ax, 1.55, 1.35, 2.7, 1.25, "センサーの観測\n$z_k = H x_k + v_k$", ec=GRAY)
    ax.text(1.55, 0.62, "今を測れるが、毎回ばらつく", ha="center", va="top", fontsize=9.5, color=MUTE)
    box(ax, 5.15, 2.45, 2.9, 1.9, "カルマンフィルタ\n分散の小さい方を信じる\n$K = P^- H^\\top (H P^- H^\\top + R)^{-1}$",
        ec=EST, lw=2.0, fs=10.5)
    box(ax, 8.65, 2.45, 2.2, 1.45, "推定 $\\hat{x}_k$ と\n分散 $P_k$", ec=INK, lw=1.8, bold=True)
    arrow(ax, (2.95, 3.4), (3.68, 2.85), AUX)
    arrow(ax, (2.95, 1.5), (3.68, 2.05), GRAY)
    arrow(ax, (6.62, 2.45), (7.52, 2.45), EST, lw=2.0)
    arrow(ax, (8.65, 3.2), (2.2, 4.25), INK, rad=0.12, ls=(0, (4, 3)))
    ax.text(5.6, 4.62, "次の時刻へ（1 つ前の推定だけを持てばよい）", ha="center", fontsize=9.5, color=MUTE)
    dp.finish(fig, "カルマンフィルタの考え方の概念図", 22)
    dp.save(fig, out / "k8_fa", dpi=DPI)


def k8_fb(out, r):
    """図 23：A 予測→更新の 1 段の分布、B 位置の標準偏差の鋸歯（予測で広がり観測で縮む）。"""
    from scipy.stats import norm
    k = 2  # 3 回目の観測（まだ分散が大きく、変化が見やすい）
    m0, s0 = r["xe"][k - 1, 0], np.sqrt(r["Pe"][k - 1, 0, 0])
    mp, sp = r["xp"][k, 0], np.sqrt(r["Pp"][k, 0, 0])
    zk, sz = r["z"][k], r["p"]["sig_z"]
    mu, su = r["xe"][k, 0], np.sqrt(r["Pe"][k, 0, 0])
    xt = r["x"][k, 0]
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 3.0), gridspec_kw=dict(width_ratios=[1.25, 1]))
    xs = np.linspace(min(m0, zk, mp) - 4 * max(sp, sz), max(m0, zk, mp) + 4 * max(sp, sz), 600)
    a1.plot(xs, norm.pdf(xs, m0, s0), color=dp.BASE, ls=dp.BASE_LS, lw=1.3, label="1 秒前の推定")
    a1.plot(xs, norm.pdf(xs, mp, sp), color=AUX, ls=dp.AUX_LS, lw=1.6, label="予測")
    a1.plot(xs, norm.pdf(xs, zk, sz), color=INK, ls="-", lw=1.0, label="観測")
    a1.plot(xs, norm.pdf(xs, mu, su), color=EST, ls="-", lw=2.2, label="更新後")
    a1.axvline(xt, color=INK, lw=.9, ls=(0, (1, 1.5)))
    a1.text(xt, 1.0, " 真値", transform=a1.get_xaxis_transform(), fontsize=8.5, color=MUTE, va="top")
    dp.legend_top(a1, ncol=2)
    a1.set(xlabel="位置 [m]", ylim=(0, None)); dp.ylabel_top(a1, "確率密度 [1/m]")
    a1.set_ylim(0, norm.pdf(mu, mu, su) * 1.5)
    dp.panel_label(a1, "A", "")
    # B：位置の標準偏差（予測→更新の鋸歯）
    ts, ss = [], []
    m = 12
    for j in range(m):
        if j > 0:
            ts.append(j); ss.append(np.sqrt(r["Pp"][j, 0, 0]))
        ts.append(j); ss.append(np.sqrt(r["Pe"][j, 0, 0]))
    ts = np.r_[-0.0, ts]; ss = np.r_[np.sqrt(r["P0"][0, 0]), ss]
    a2.plot(ts, ss, color=EST, lw=1.6, label="位置の標準偏差 √P")
    a2.axhline(sz, color=dp.BASE, ls=dp.BASE_LS, lw=1.3, label="観測の σ")
    dp.legend_top(a2, ncol=1)
    a2.set(xlabel="時刻 [s]", xlim=(-0.3, m - 0.7)); dp.ylabel_top(a2, "[m]")
    dp.fit23(a2, ss)
    a2.set_ylim(0, a2.get_ylim()[1])
    dp.panel_label(a2, "B", "")
    dp.finish(fig, "予測で広がり観測で縮む位置の分布（A 時刻 2 s の 1 段、B 最初の 12 秒）", 23)
    dp.save(fig, out / "k8_fb", dpi=DPI)
    return dict(k=k, s0=s0, sp=sp, sz=sz, su=su, K=r["K"][k], s_ss=float(np.sqrt(r["Pe"][-1, 0, 0])),
                K_ss=float(r["K"][-1]))


def k8_fc(out, r):
    """図 24：A 真値・観測・推定の時系列（20 秒の窓）、B 誤差の時系列と RMSE。"""
    t, x, z, xe = r["t"], r["x"][:, 0], r["z"], r["xe"][:, 0]
    ez, ef = z - x, xe - x
    burn = 0  # RMSE は 120 秒すべて（初めの収束の途中も含む）
    R_z, R_f = rmse(ez[burn:]), rmse(ef[burn:])
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 3.1), gridspec_kw=dict(width_ratios=[1, 1.25]))
    w = (t >= 40) & (t <= 60)
    a1.plot(t[w], x[w], color=INK, lw=2.2, label="真値")
    a1.plot(t[w], z[w], "o", ms=3.6, mfc="white", mec=AUX, mew=1.0, ls="None", label="観測（GPS）")
    a1.plot(t[w], xe[w], color=EST, lw=1.6, label="推定")
    dp.legend_top(a1, ncol=3)
    a1.get_legend().set_bbox_to_anchor((1, 1.12))
    a1.set(xlabel="時刻 [s]"); dp.ylabel_top(a1, "位置 [m]"); dp.fit23(a1, np.r_[x[w], xe[w]])
    dp.panel_label(a1, "A", "")
    a1.texts[-1].set_position((0, 1.24))
    a2.plot(t, ez, color=AUX, lw=.7, marker="o", ms=2.4, mfc="white", mec=AUX, mew=.8, label=f"観測の誤差（RMSE {dp.fmt(R_z, 2)} m）")
    a2.plot(t, ef, color=EST, lw=1.6, label=f"推定の誤差（RMSE {dp.fmt(R_f, 2)} m）")
    a2.axhline(0, color=INK, lw=.9)
    a2.legend(loc="lower right", bbox_to_anchor=(1, 1.12), ncol=1, fontsize=9, borderaxespad=0, handlelength=2.2)
    a2.set(xlabel="時刻 [s]", xlim=(0, t[-1])); dp.ylabel_top(a2, "誤差（推定 − 真値）[m]")
    dp.fit23(a2, np.r_[ez, ef])
    dp.panel_label(a2, "B", "")
    a2.texts[-1].set_position((0, 1.24))
    dp.finish(fig, "GPS の観測とカルマンフィルタの推定の比較（120 秒、σ 5 m）", 24)
    dp.save(fig, out / "k8_fc", dpi=DPI)
    return dict(rmse_z=R_z, rmse_f=R_f, ratio=R_f / R_z, burn=burn)


# ════════════════════════════════════════════════════════════
# k=9 EKF-SLAM：部屋を回る掃除ロボットが、家具を目印に自分の位置と地図を同時に推定する
# ════════════════════════════════════════════════════════════
SL = dict(dt=0.1, v=0.3, side=(5.0, 3.0), start=(1.5, 1.5), laps=1.3,
          sig_v=0.03, sig_w=np.deg2rad(4.0), sig_r=0.05, sig_b=np.deg2rad(2.0), rmax=1.6, obs_every=5)
# 家具の位置（目印、部屋 8 m × 6 m）
LMS = np.array([[0.6, 0.7], [2.6, 0.6], [4.4, 0.55], [6.2, 0.7], [7.4, 1.6], [7.4, 3.3], [7.3, 5.2],
                [5.4, 5.4], [3.6, 5.45], [1.8, 5.4], [0.6, 4.3], [0.55, 2.6]])


