"""脳・認知科学（k=14 Hubel & Wiesel 1962）の図をすべて作り直す。
使い方：python3 make_figs.py   （このファイルの横の img/ に書く。乱数の種は SEED で固定）
- 図 40（概念図）、図 41（方法の図）、図 42（再現）：matplotlib ＋ kit/dataplots
- 入口の挿絵 k14_s1.png は 3D（s1_3d/make_all.sh。anatomy-bio の人体＋scene3d の机・画面）。ここでは作り直さない
モデル：Gabor 受容野（空間フィルター）＋線形の重みづけ和＋半波整流。棒の刺激を回して応答を計算し、方位のチューニング曲線にする。
このモデルの計算（棒の画素の取り方・Gabor・整流・OSI・HWHH）は report/brain/section.html の JS と同じ式。値は img/values.json。
"""
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE / "img"
KIT = Path("/mnt/project-files/skill-fixes/work/visual-orchestrator/kit")
sys.path.insert(0, str(KIT / "dataplots"))
import dataplots as dp  # noqa: E402

plt = dp.setup()
from matplotlib.colors import LinearSegmentedColormap  # noqa: E402
from matplotlib.patches import Circle, Ellipse, FancyArrowPatch, Polygon, Rectangle  # noqa: E402

SEED = 19621962
INK, MUTE, EST, AUX, FIT = dp.INK, dp.MUTE, dp.EST, dp.AUX, dp.FIT

# ── モデルの定数（視野の単位は「度」）────────────────────────────
N, HALF, SS = 96, 3.0, 3          # 格子 96×96、視野 −3〜+3 度、1 画素を 3×3 に分けて棒の面積を数える
DX = 2 * HALF / N
SX, SY, LAM = 0.4, 1.0, 1.2       # 受容野：幅方向の σ_x、長さ方向の σ_y、縞の周期 λ [度]
BAR_W, BAR_L = 0.5, 4.0           # 棒の太さと長さ [度]
K_GAIN = 60.0                     # 発火率 [spikes/s] ＝ K_GAIN × max(0, 線形の応答)
TRIALS, T_PRES = 10, 1.0          # ポアソンの点：1 回 1 s の提示を 10 回
THETAS = np.arange(-90, 90, 5)    # 棒の角度 [度]（縦から反時計回り）

_xs = (np.arange(N) + 0.5) / N * 2 * HALF - HALF
X, Y = np.meshgrid(_xs, _xs[::-1])    # 行が上から下（Y は上が正）
_off = ((np.arange(SS) + 0.5) / SS - 0.5) * DX


def gabor(sx=SX, sy=SY, lam=LAM):
    """縦長の Gabor 受容野（直流成分を引いて、興奮と抑制がつり合う形）。中央が興奮、左右が抑制。"""
    k = 2 * np.pi / lam
    return np.exp(-Y ** 2 / (2 * sy ** 2)) * np.exp(-X ** 2 / (2 * sx ** 2)) * (np.cos(k * X) - np.exp(-k * k * sx * sx / 2))


def bar(theta, w=BAR_W, length=BAR_L):
    """棒の刺激（背景 0、棒 1）。theta は縦から反時計回りの角度 [度]。画素を SS×SS に分けた面積の割合。"""
    t = np.deg2rad(theta)
    cov = np.zeros_like(X)
    for ox in _off:
        for oy in _off:
            x, y = X + ox, Y + oy
            u = x * np.cos(t) + y * np.sin(t)       # 棒の幅方向
            v = -x * np.sin(t) + y * np.cos(t)      # 棒の長さ方向
            cov += (np.abs(u) <= w / 2) & (np.abs(v) <= length / 2)
    return cov / SS ** 2


def linear_resp(g, theta, w=BAR_W, length=BAR_L):
    return float((g * bar(theta, w, length)).sum() * DX * DX)


def rate(r):
    return K_GAIN * max(0.0, r)


def tuning(g, w=BAR_W, length=BAR_L, thetas=THETAS):
    lin = np.array([linear_resp(g, t, w, length) for t in thetas])
    return lin, np.maximum(0.0, lin) * K_GAIN


def osi(th, r):
    """方位選択性指数 OSI ＝ |Σ r e^{i2θ}| / Σ r（0＝方位に無関係、1＝1 つの方位だけ）。"""
    a = np.deg2rad(th)
    s = r.sum()
    return float(np.abs((r * np.exp(2j * a)).sum()) / s) if s > 0 else 0.0


def hwhh(th, r):
    """半値半幅 HWHH [度]：最大値の半分まで下がる角度の、最適方位からの幅（左右の平均）。半分まで下がらなければ nan。"""
    n = r.size
    i0 = int(np.argmax(r)); half = r[i0] / 2
    step = th[1] - th[0]
    out = []
    for sgn in (1, -1):
        d = None
        for k in range(1, n):
            a, b = r[(i0 + sgn * (k - 1)) % n], r[(i0 + sgn * k) % n]
            if b <= half < a or (a > half >= b):
                d = (k - 1 + (a - half) / (a - b)) * step
                break
        out.append(d)
    return float("nan") if None in out else float(np.mean(out))


info = {}
ORANGE_BLUE = LinearSegmentedColormap.from_list("rf", [AUX, "#ffffff", EST])   # 青＝抑制、白＝0、橙＝興奮


def draw_rf(ax, g, vmax=None):
    vmax = vmax or np.abs(g).max()
    ax.imshow(g, cmap=ORANGE_BLUE, vmin=-vmax, vmax=vmax, extent=(-HALF, HALF, -HALF, HALF), interpolation="nearest")


def draw_bar_outline(ax, theta, w=BAR_W, length=BAR_L, **kw):
    t = np.deg2rad(theta)
    c = np.array([[-w / 2, -length / 2], [w / 2, -length / 2], [w / 2, length / 2], [-w / 2, length / 2]])
    # 棒の幅方向 u=(cos t, sin t)、長さ方向 v=(−sin t, cos t)
    P = np.array([[u * np.cos(t) - v * np.sin(t), u * np.sin(t) + v * np.cos(t)] for u, v in c])
    ax.add_patch(Polygon(P, closed=True, fill=False, **kw))


# ════════════════════════════════════════════════════════════════════
# 図 40　概念図：丸い受容野をそろえて並べると、細長い受容野になる
# ════════════════════════════════════════════════════════════════════
def fig40():
    fig, ax = plt.subplots(figsize=(8.8, 3.9))
    ax.set_xlim(0, 100); ax.set_ylim(0, 48); ax.set_aspect("equal"); ax.axis("off")

    def lgn(x, y):
        ax.add_patch(Circle((x, y), 5.0, fc="#ffffff", ec=AUX, lw=2.0))
        ax.add_patch(Circle((x, y), 2.4, fc=EST, ec=EST))
    for y in (33, 22, 11):
        lgn(12, y)
    ax.text(12, 43.5, "外側膝状体の細胞\n（丸い受容野）", ha="center", va="center", fontsize=10, color=INK)
    ax.text(12, 3.8, "橙＝光で興奮する中心\n青＝まわり", ha="center", va="top", fontsize=9, color=MUTE)
    ax.add_patch(Circle((46, 22), 5.2, fc="#ffffff", ec=INK, lw=2.2))
    ax.text(46, 22, "細胞", ha="center", va="center", fontsize=10.5, color=INK)
    ax.text(46, 30.5, "視覚野の細胞", ha="center", va="center", fontsize=10, color=INK)
    for y in (33, 22, 11):
        ax.add_patch(FancyArrowPatch((17.8, y), (40.8, 22 + (y - 22) * 0.3), arrowstyle="-|>", mutation_scale=12, color=INK, lw=1.4))
    ax.text(30, 41, "興奮性のつながりが\n縦にそろって集まる（仮説）", ha="center", va="center", fontsize=9, color=MUTE)
    # 結果：細長い受容野
    cx, cy = 80, 22
    ax.add_patch(Rectangle((cx - 9, cy - 13), 18, 26, fc="#ffffff", ec=INK, lw=1.0))
    ax.add_patch(Rectangle((cx - 9, cy - 13), 6, 26, fc=AUX, ec="none", alpha=.45))
    ax.add_patch(Rectangle((cx + 3, cy - 13), 6, 26, fc=AUX, ec="none", alpha=.45))
    ax.add_patch(Rectangle((cx - 3, cy - 13), 6, 26, fc=EST, ec="none", alpha=.8))
    ax.add_patch(FancyArrowPatch((52.0, 22), (68.5, 22), arrowstyle="-|>", mutation_scale=13, color=INK, lw=1.6))
    ax.text(80, 38, "細長い受容野", ha="center", va="center", fontsize=10, color=INK)
    ax.text(80, 6.8, "縦の線で強く応答、\n横の線では弱い", ha="center", va="top", fontsize=9.5, color=INK)
    dp.finish(fig, "丸い受容野が縦に並んで集まり、細長い受容野になる考え方", no=40)
    dp.save(fig, OUT / "k14_fa", dpi=240)


# ════════════════════════════════════════════════════════════════════
# 図 41　方法の図：Gabor 受容野と、角度の違う棒への応答
# ════════════════════════════════════════════════════════════════════
def fig41():
    g = gabor()
    angles = [0, 45, 90]
    fig, axs = plt.subplots(1, 4, figsize=(10.4, 3.3), sharex=True, sharey=True)
    a = axs[0]
    draw_rf(a, g)
    rows = []
    for ax_, th, lab in zip(axs[1:], angles, "BCD"):
        draw_rf(ax_, g)
        draw_bar_outline(ax_, th, ec=INK, lw=1.8)
        lin = linear_resp(g, th)
        rows.append(dict(theta=th, linear=round(lin, 4), rate=round(rate(lin), 2)))
        ax_.text(0, -HALF + 0.35, f"{rate(lin):.1f} spikes/s", ha="center", va="bottom", fontsize=9.5, color=INK,
                 bbox=dict(boxstyle="square,pad=.2", fc="white", ec="none", alpha=.85))
    for ax_ in axs:
        ax_.set_xlim(-HALF, HALF); ax_.set_ylim(-HALF, HALF); ax_.set_xticks([-2, 0, 2]); ax_.set_yticks([-2, 0, 2])
        ax_.set_xlabel("横の位置 [度]")
    for ax_ in axs:
        dp.ylabel_top(ax_, "縦の位置 [度]")
    dp.panel_label(axs[0], "A", "受容野")
    for ax_, th, lab in zip(axs[1:], angles, "BCD"):
        dp.panel_label(ax_, lab, f"棒 {th}°")
    fig.subplots_adjust(wspace=.12)
    dp.finish(fig, "Gabor 受容野（橙＝興奮、青＝抑制）に重ねた棒と、棒の角度ごとの発火率", no=41)
    dp.save(fig, OUT / "k14_fb", dpi=240)
    info["k14_fb"] = dict(rf=dict(sigma_x=SX, sigma_y=SY, lam=LAM), bar=dict(w=BAR_W, L=BAR_L), K_gain=K_GAIN, rows=rows)


# ════════════════════════════════════════════════════════════════════
# 図 42　再現：方位のチューニング曲線
# ════════════════════════════════════════════════════════════════════
def fig42():
    rng = np.random.default_rng(SEED)
    g_el = gabor(SX, SY)
    g_sh = gabor(SX, SX)
    lin_el, r_el = tuning(g_el)
    lin_sh, r_sh = tuning(g_sh)
    counts = rng.poisson(r_el[None, :] * T_PRES, size=(TRIALS, THETAS.size)).mean(0) / T_PRES   # 10 回の平均 [spikes/s]
    m_el = dict(osi=osi(THETAS, r_el), hwhh=hwhh(THETAS, r_el), peak=float(r_el.max()), ortho=float(r_el[THETAS == 90][0] if False else r_el[THETAS == -90][0]))
    m_sh = dict(osi=osi(THETAS, r_sh), hwhh=hwhh(THETAS, r_sh), peak=float(r_sh.max()))
    # 受容野の細長さ σ_y/σ_x と OSI
    ratios = np.array([1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0])
    osis = []
    for rt in ratios:
        _, rr = tuning(gabor(SX, SX * rt))
        osis.append(osi(THETAS, rr))
    osis = np.array(osis)

    fig, axs = plt.subplots(1, 2, figsize=(10.4, 3.5), gridspec_kw=dict(width_ratios=[1.35, 1]))
    a = axs[0]
    a.plot(THETAS, r_el, color=INK, lw=1.9, label=f"細長い受容野（σy/σx ＝ {SY / SX:.1f}）")
    a.plot(THETAS, r_sh, color=EST, lw=1.6, ls=(0, (4, 2)), label="短い受容野（σy/σx ＝ 1.0）")
    a.plot(THETAS, counts, ls="none", marker="o", ms=3.6, mfc="white", mec=INK, mew=1.0, label="細長い受容野のポアソン乱数（10 回の平均）")
    a.set_xlim(-90, 90); a.set_xticks([-90, -45, 0, 45, 90])
    dp.fit23(a, np.r_[r_el, r_sh, counts]); a.set_ylim(-3, a.get_ylim()[1]); dp.ylabel_top(a, "発火率 [spikes/s]"); a.set_xlabel("棒の角度（縦から反時計回り）[度]")
    dp.legend_top(a, ncol=1)
    b = axs[1]
    b.plot(ratios, osis, color=INK, lw=1.8, marker="o", ms=4.2)
    i25 = int(np.where(ratios == SY / SX)[0][0])
    b.plot([ratios[i25]], [osis[i25]], marker="o", ms=8, mfc="white", mec=INK, mew=1.8, ls="none")
    b.annotate(f"OSI {osis[i25]:.2f}", xy=(ratios[i25], osis[i25]), xytext=(ratios[i25] - 0.2, osis[i25] - 0.2), fontsize=9, color=INK,
               ha="right", arrowprops=dict(arrowstyle="-", color=MUTE, lw=.8))
    b.set_xlim(0.8, 4.2)
    dp.fit23(b, osis); dp.ylabel_top(b, "方位選択性指数 OSI [0〜1]"); b.set_xlabel("受容野の細長さ σy/σx [倍]")
    dp.panel_label(a, "A", "方位のチューニング曲線"); dp.panel_label(b, "B", "細長いほど方位に選択的")
    fig.subplots_adjust(wspace=.3)
    dp.finish(fig, "Gabor 受容野モデルで計算した方位のチューニング曲線と OSI", no=42)
    dp.save(fig, OUT / "k14_fc", dpi=240)
    info["k14_fc"] = dict(
        seed=SEED, trials=TRIALS, t_pres_s=T_PRES, K_gain=K_GAIN,
        thetas=[int(t) for t in THETAS],
        rate_elongated=[round(float(x), 4) for x in r_el], rate_short=[round(float(x), 4) for x in r_sh],
        elongated=dict(peak=round(m_el["peak"], 2), osi=round(m_el["osi"], 3), hwhh=round(m_el["hwhh"], 1),
                       at_minus90=round(float(r_el[THETAS == -90][0]), 2), at_0=round(float(r_el[THETAS == 0][0]), 2)),
        short=dict(peak=round(m_sh["peak"], 2), osi=round(m_sh["osi"], 3), hwhh=None if np.isnan(m_sh["hwhh"]) else round(m_sh["hwhh"], 1)),
        ratios=[float(x) for x in ratios], osi_by_ratio=[round(float(x), 3) for x in osis],
        poisson_rmse=round(float(np.sqrt(np.mean((counts - r_el) ** 2))), 2))


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    fig40(); fig41(); fig42()
    (OUT / "values.json").write_text(json.dumps(info, ensure_ascii=False, indent=1))
    print(json.dumps({k: v for k, v in info.items()}, ensure_ascii=False, indent=1)[:3500])
