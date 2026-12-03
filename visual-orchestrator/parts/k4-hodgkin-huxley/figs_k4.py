# 元：/mnt/project-files/famous-papers/life/make_figs.py L1-190（HH の式・fig10〜12）（2026-12-03 に写した切り出し。元が正。単体では動かない所がある）
"""生命科学・神経（k=4 Hodgkin & Huxley 1952、k=5 Michaelis & Menten 1913）の図をすべて作り直す。
使い方：python3 make_figs.py   （このファイルの横の img/ に書く。乱数の種は SEED で固定）
- 図 10・13（概念図）、図 11・14（方法の図）、図 12・15（再現）：matplotlib ＋ kit/dataplots
- 入口の挿絵 k4_s1.svg・k5_s1.svg（手で書いた SVG）を playwright で 2 倍の PNG に撮る
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import curve_fit

HERE = Path(__file__).resolve().parent
OUT = HERE / "img"
KIT = Path("/mnt/project-files/skill-fixes/work/visual-orchestrator/kit")
sys.path.insert(0, str(KIT / "dataplots"))
import dataplots as dp  # noqa: E402

plt = dp.setup()
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch, Wedge  # noqa: E402

SEED = 20131913
INK, MUTE, EST, AUX, FIT, BAND = dp.INK, dp.MUTE, dp.EST, dp.AUX, dp.FIT, dp.BAND
info = {}

# ════════════════════════════════════════════════════════════════════
# k = 4　Hodgkin & Huxley 1952（図 10・11・12）
# 原論文の符号：V は静止電位からのずれ、脱分極が負。ここでは u = −V（脱分極が正、静止 0 mV）で積分する。
# 数学的には同じ式。現代の基準（静止 −65 mV）にするには u − 65 とする。
# ════════════════════════════════════════════════════════════════════
G_NA, G_K, G_L = 120.0, 36.0, 0.3          # mS/cm²（論文は m.mho/cm²）
V_NA, V_K, V_L = -115.0, 12.0, -10.613     # mV、原論文の符号（脱分極が負）
C_M = 1.0                                  # µF/cm²
TEMP_C = 6.3                               # 速度定数の温度（Q10 = 3 で補正。6.3 °C なら係数 1）
PHI = 3 ** ((TEMP_C - 6.3) / 10)


def hh_rates(u):
    V = -np.asarray(u, float) + 1e-9      # 原論文の V（0/0 を避ける小さなずれ）
    am = 0.1 * (V + 25) / (np.exp((V + 25) / 10) - 1); bm = 4 * np.exp(V / 18)
    ah = 0.07 * np.exp(V / 20); bh = 1 / (np.exp((V + 30) / 10) + 1)
    an = 0.01 * (V + 10) / (np.exp((V + 10) / 10) - 1); bn = 0.125 * np.exp(V / 80)
    return [PHI * x for x in (am, bm, ah, bh, an, bn)]


def hh_rhs(t, y):
    u, m, h, n = y
    am, bm, ah, bh, an, bn = hh_rates(u)
    V = -u
    i_ion = G_NA * m ** 3 * h * (V - V_NA) + G_K * n ** 4 * (V - V_K) + G_L * (V - V_L)   # 原論文の式（外向きが正）
    dV = -i_ion / C_M
    return [-dV, am * (1 - m) - bm * m, ah * (1 - h) - bh * h, an * (1 - n) - bn * n]


def hh_rest():
    am, bm, ah, bh, an, bn = hh_rates(0.0)
    return [am / (am + bm), ah / (ah + bh), an / (an + bn)]


def hh_run(u0, t_end=12.0):
    """膜の活動電位（論文の「membrane action potential」と同じ形）：時刻 0 に膜を u0 だけ脱分極させて放す。"""
    t = np.arange(0, t_end + 1e-9, 0.01)
    s = solve_ivp(hh_rhs, (0, t_end), [u0] + hh_rest(), t_eval=t, max_step=0.01, rtol=1e-8, atol=1e-10)
    return s.t, s.y


def fig10():
    """膜の等価回路（概念図）。"""
    fig, ax = plt.subplots(figsize=(8.0, 3.9))
    ax.set_xlim(0, 100); ax.set_ylim(0, 52); ax.axis("off")
    top, bot = 44, 10
    ax.plot([6, 94], [top, top], color=INK, lw=2.2); ax.plot([6, 94], [bot, bot], color=INK, lw=2.2)
    ax.text(3, top, "細胞の外", ha="right", va="center", fontsize=10.5, color=INK)
    ax.text(3, bot, "細胞の中", ha="right", va="center", fontsize=10.5, color=INK)
    xs = [18, 42, 64, 84]

    def wire(x, y0, y1, c=INK):
        ax.plot([x, x], [y0, y1], color=c, lw=2)

    # コンデンサ（膜そのもの）
    x = xs[0]; wire(x, top, 29); wire(x, 25, bot)
    ax.plot([x - 5, x + 5], [29, 29], color=INK, lw=3); ax.plot([x - 5, x + 5], [25, 25], color=INK, lw=3)
    ax.text(x, 5, "膜の静電容量\n$C_M$", ha="center", va="top", fontsize=10, color=INK)

    def branch(x, c, lab, var=True):
        wire(x, top, 38, c)
        # 抵抗（ジグザグ）
        zz_y = np.linspace(38, 28, 9); zz_x = x + np.array([0, 2, -2, 2, -2, 2, -2, 2, 0])
        ax.plot(zz_x, zz_y, color=c, lw=2)
        if var:
            ax.add_patch(FancyArrowPatch((x - 5, 26.5), (x + 5, 39.5), arrowstyle="-|>", mutation_scale=12, color=c, lw=1.4))
        wire(x, 28, 23, c)
        # 電池（長い線と短い線）
        ax.plot([x - 4.5, x + 4.5], [23, 23], color=c, lw=2.2); ax.plot([x - 2.5, x + 2.5], [20.5, 20.5], color=c, lw=3.6)
        wire(x, 20.5, bot, c)
        ax.text(x, 5, lab, ha="center", va="top", fontsize=10, color=INK)

    branch(xs[1], EST, "Na⁺ の通り道\n$g_{Na}$ と $E_{Na}$")
    branch(xs[2], AUX, "K⁺ の通り道\n$g_K$ と $E_K$")
    branch(xs[3], MUTE, "漏れ\n$g_L$ と $E_L$", var=False)
    ax.text(50, 50.5, "斜めの矢印＝電位と時間で変わるコンダクタンス", ha="center", va="center", fontsize=9.5, color=MUTE)
    dp.finish(fig, "イカの巨大軸索の膜を表す電気回路", no=10)
    dp.save(fig, OUT / "k4_fa", dpi=240)


def fig11():
    """1 回の活動電位の間のゲート変数と、Na・K のコンダクタンス。"""
    u0 = 15.0
    t, y = hh_run(u0, 8.0)
    u, m, h, n = y
    gna = G_NA * m ** 3 * h; gk = G_K * n ** 4
    fig, axs = plt.subplots(1, 2, figsize=(9.6, 3.3), sharex=True)
    a = axs[0]
    a.plot(t, m, color=INK, lw=1.8, label="m（Na の開く門）")
    a.plot(t, h, color=EST, lw=1.6, ls=(0, (5, 2)), label="h（Na の閉じる門）")
    a.plot(t, n, color=AUX, lw=1.6, ls=(0, (1.5, 1.5)), label="n（K の門）")
    dp.fit23(a, np.r_[m, h, n]); dp.ylabel_top(a, "開いている割合 [0〜1]"); a.set_xlabel("時間 [ms]")
    dp.legend_top(a, ncol=1)
    b = axs[1]
    b.plot(t, gna, color=EST, lw=1.8, label="$g_{Na}$ ＝ 120 m³h")
    b.plot(t, gk, color=AUX, lw=1.6, ls=(0, (3, 2)), label="$g_K$ ＝ 36 n⁴")
    dp.fit23(b, np.r_[gna, gk]); dp.ylabel_top(b, "コンダクタンス [mS/cm²]"); b.set_xlabel("時間 [ms]")
    dp.legend_top(b, ncol=1)
    dp.panel_label(a, "A"); dp.panel_label(b, "B")
    fig.subplots_adjust(wspace=.3)
    dp.finish(fig, f"活動電位 1 回の間のゲート変数とコンダクタンス（{u0:.0f} mV の脱分極から）", no=11)
    dp.save(fig, OUT / "k4_fb", dpi=240)
    k_na, k_k = int(np.argmax(gna)), int(np.argmax(gk))
    info["k4_fb"] = dict(u0=u0, gna_peak=round(float(gna[k_na]), 1), t_gna=round(float(t[k_na]), 2),
                         gk_peak=round(float(gk[k_k]), 1), t_gk=round(float(t[k_k]), 2),
                         m_peak=round(float(m.max()), 3), h_min=round(float(h.min()), 3), n_peak=round(float(n.max()), 3))


def threshold():
    lo, hi = 5.0, 8.0
    for _ in range(30):
        mid = (lo + hi) / 2
        _, y = hh_run(mid, 15.0)
        (hi, lo) = (mid, lo) if y[0].max() > 50 else (hi, mid)
    return lo, hi


def fig12():
    lo, hi = threshold()
    th = (lo + hi) / 2
    fig, axs = plt.subplots(1, 2, figsize=(10.4, 3.4), gridspec_kw=dict(width_ratios=[1.5, 1]))
    a = axs[0]
    cases = [(6.0, dict(color=dp.BASE, ls=dp.BASE_LS, lw=1.4)), (7.0, dict(color=AUX, ls=(0, (3, 2)), lw=1.6)),
             (15.0, dict(color=EST, lw=1.6)), (90.0, dict(color=INK, lw=1.8))]
    allu, peaks = [], {}
    for u0, st in cases:
        t, y = hh_run(u0, 12.0)
        a.plot(t, y[0], label=f"{u0:.0f} mV", **st); allu.append(y[0]); peaks[u0] = float(y[0].max())
    dp.fit23(a, np.concatenate(allu)); dp.ylabel_top(a, "膜電位のずれ [mV]"); a.set_xlabel("時間 [ms]")
    dp.legend_top(a, ncol=4)
    b = axs[1]
    d = np.r_[np.linspace(0, 6.0, 13), np.linspace(6.05, 6.6, 12), np.linspace(7, 20, 14)]
    pk = np.array([hh_run(x, 15.0)[1][0].max() for x in d])
    b.plot(d, pk, color=INK, lw=1.8, marker="o", ms=3.2)
    b.axvline(th, color=dp.BASE, ls=dp.BASE_LS, lw=1.1)
    dp.fit23(b, pk); dp.ylabel_top(b, "最大の脱分極 [mV]"); b.set_xlabel("最初に与えた脱分極 [mV]")
    b.annotate(f"しきい値 {th:.2f} mV", xy=(th, 40), xytext=(th + 2.0, 40), fontsize=9, color=INK, va="center",
               arrowprops=dict(arrowstyle="-", color=MUTE, lw=.8))
    dp.panel_label(a, "A", "最初の脱分極を変えた膜の活動電位"); dp.panel_label(b, "B", "全か無か")
    fig.subplots_adjust(wspace=.3)
    dp.finish(fig, "Hodgkin–Huxley 方程式で計算した活動電位としきい値（6.3 °C、静止電位 0 mV）", no=12)
    dp.save(fig, OUT / "k4_fc", dpi=240)
    below = pk[d < lo].max(); above = pk[d > hi].min()
    info["k4_fc"] = dict(threshold_mV=[round(lo, 4), round(hi, 4)], peaks={str(k): round(v, 1) for k, v in peaks.items()},
                         peak_max_below=round(float(below), 1), peak_min_above=round(float(above), 1),
                         peak_at_20=round(float(pk[-1]), 1))


# ════════════════════════════════════════════════════════════════════
# k = 5　Michaelis & Menten 1913（図 13・14・15）
# E + S ⇌ ES → E + P を質量作用の常微分方程式で解く。真の値は Km = 16.7 mM、Vmax = 0.76 mM/min
# （Johnson & Goody 2011 が原論文から出した値に合わせた）。測る値には雑音を足し、初速度から当てはめ直す。
# ════════════════════════════════════════════════════════════════════
E0 = 1e-3                 # mM（酵素の総量）
KCAT = 760.0              # 1/min → Vmax = KCAT·E0 = 0.76 mM/min
KM_TRUE = 16.7            # mM
KM1 = 100 * KCAT          # k−1（速い平衡：k−1 ≫ kcat。Michaelis と Menten の仮定）
K1 = (KM1 + KCAT) / KM_TRUE
S0S = np.array([2.6, 5.2, 10.4, 20.8, 41.6, 83.3, 166.7, 333.0])   # mM。20.8〜333 は原論文の 5 本と同じ濃さ
T_OBS = np.arange(0, 5.01, 0.5)   # min：最初の 5 分を 30 秒ごとに読む
NOISE = 0.02              # mM：読みの雑音の SD


