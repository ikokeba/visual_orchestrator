# 元：/mnt/project-files/famous-papers/bio/make_figs.py L1-251（ECGSYN・雑音・Pan–Tompkins・照合・k1_figs）（2026-12-03 に写した切り出し。元が正。単体では動かない所がある）
#!/usr/bin/env python3
"""生体信号・医療計測（bio）の図をすべて作り直す。乱数の種は固定（SEED）。
k=1 Pan & Tompkins 1985：ECGSYN（McSharry et al. 2003）を自前で実装した合成心電図に雑音を足し、Pan–Tompkins の段を実装して検出を評価
k=2 Mukkamala et al. 2015：Moens–Korteweg の式と E = E0·exp(αP) から PTT–血圧の関係を計算し、較正 1 回の推定で拍ごとの DBP を追う模擬
k=3 Bland & Altman 1986：論文の表 1（Wright と mini Wright の最大呼気流量、17 人）で相関と一致の限界を描く
使い方：python3 make_figs.py [--out img]   （入口の挿絵の SVG→PNG は node の playwright で撮る）
"""
import argparse, json, pathlib, subprocess, sys, textwrap
import numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import lfilter, find_peaks, butter, filtfilt, resample_poly

KIT = pathlib.Path("/mnt/project-files/skill-fixes/work/visual-orchestrator/kit")
sys.path.insert(0, str(KIT / "dataplots"))
import dataplots as dp

SEED = 20261202
DPI = 250                      # 7.2 in × 250 = 1800 px（幅 1600 px 以上）
OUT = pathlib.Path("img")
RESULTS = {}                   # 原稿に写す数値（results.json に書く）


# ════════════════ k=1 Pan & Tompkins ════════════════

def ecgsyn(dur, hr=70, fs=200, rng=None, fs_int=1000, hr_std=2.0, lfhf=0.5):
    """ECGSYN（McSharry et al. 2003, IEEE TBME 50(3):289-294）の力学モデル。
    θ は角速度 ω = 2π/RR(t) で回り、z は 5 つのガウス（P・Q・R・S・T）で押される。
    RR(t) は 0.1 Hz（Mayer 波）と 0.25 Hz（呼吸性洞性不整脈）の 2 つの山のスペクトル（LF/HF = lfhf）。
    戻り値：t, ecg [mV]（範囲を −0.4〜1.2 mV にそろえる）, R 波の時刻 [s]"""
    rng = rng or np.random.default_rng(SEED)
    # PQRST の角度・振幅・幅（McSharry 2003 の表 1）と、心拍数による幅の伸縮（ECGSYN の実装と同じ）
    ti = np.array([-np.pi / 3, -np.pi / 12, 0, np.pi / 12, np.pi / 2])
    ai = np.array([1.2, -5.0, 30.0, -7.5, 0.75])
    bi = np.array([0.25, 0.1, 0.1, 0.1, 0.4])
    hf = np.sqrt(hr / 60); hf2 = np.sqrt(hf)
    bi = bi * hf; ti = ti * np.array([hf2, hf, 1, hf, hf2])
    # RR の時系列（1 Hz の格子で作り、補間）
    n = int(2 ** np.ceil(np.log2(dur + 64)))
    f = np.fft.rfftfreq(n, 1.0)
    s = (np.exp(-(f - .1) ** 2 / (2 * .01 ** 2)) * lfhf / (1 + lfhf) + np.exp(-(f - .25) ** 2 / (2 * .01 ** 2)) / (1 + lfhf))
    ph = rng.uniform(0, 2 * np.pi, len(f))
    rr = np.fft.irfft(np.sqrt(s) * np.exp(1j * ph), n)
    rr = (rr - rr.mean()) / rr.std()
    rr_mean = 60 / hr; rr_std = 60 * hr_std / hr ** 2
    rr = rr_mean + rr_std * rr
    dt = 1 / fs_int; t_int = np.arange(int(dur * fs_int)) * dt
    rr_t = np.interp(t_int, np.arange(n), rr)
    theta = -np.pi + np.cumsum(2 * np.pi / rr_t) * dt
    wrap = np.mod(theta + np.pi, 2 * np.pi) - np.pi
    drive = np.zeros_like(t_int)
    for a, b, th in zip(ai, bi, ti):
        d = np.mod(wrap - th + np.pi, 2 * np.pi) - np.pi
        drive += -a * d * np.exp(-d ** 2 / (2 * b ** 2))
    z = lfilter([dt], [1, -(1 - dt)], drive)           # z' = drive − z（z0 = 0。基線の揺れは雑音として後で足す）
    # R 波の時刻＝θ が 0 を負から正へまたぐとき
    k = np.where((wrap[:-1] < 0) & (wrap[1:] >= 0))[0]
    r_t = t_int[k] + dt * (-wrap[k] / (wrap[k + 1] - wrap[k]))
    zz = resample_poly(z, fs, fs_int)
    zz = (zz - zz.min()) / (zz.max() - zz.min()) * 1.6 - 0.4
    t = np.arange(len(zz)) / fs
    return t, zz, r_t[(r_t > 0.5) & (r_t < dur - 0.5)]


def ecg_noise(t, k, rng, fs=200):
    """雑音の強さ k（0 = なし）。基線の揺れ（呼吸 0.25 Hz と 0.5 Hz 以下のゆらぎ）・筋電（20〜90 Hz の帯域の雑音を
    ときどき強める）・電源の雑音（50 Hz）・体の動きの突発（幅 60 ms のこぶ）を足す。"""
    n = len(t)
    bw = 0.25 * np.sin(2 * np.pi * 0.25 * t + rng.uniform(0, 6.3))
    b, a = butter(2, 0.5 / (fs / 2)); w = filtfilt(b, a, rng.standard_normal(n)); bw += 0.2 * w / w.std()
    b, a = butter(4, [10 / (fs / 2), 90 / (fs / 2)], "band"); emg = filtfilt(b, a, rng.standard_normal(n)); emg /= emg.std()
    env = 0.6 + 0.8 * (filtfilt(*butter(2, 0.3 / (fs / 2)), rng.standard_normal(n)) > 0.5)   # 筋電はときどき強まる
    pl = np.sin(2 * np.pi * 50 * t + rng.uniform(0, 6.3))
    art = np.zeros(n)
    for c in rng.uniform(0, t[-1], rng.poisson(0.06 * t[-1])):
        art += rng.choice([-1, 1]) * rng.uniform(0.2, 0.5) * np.exp(-(t - c) ** 2 / (2 * 0.04 ** 2))
    return k * (bw + 0.05 * emg * env + 0.04 * pl + art)


PT_DELAY_BP = 5 + 16    # 低域通過（5 標本）と高域通過（16 標本）の遅れ


def pan_tompkins(x, fs=200):
    """Pan & Tompkins 1985 の段（200 Hz の整数係数のフィルタ）。表示と照合のため、各段の遅れを戻して原波形にそろえる。
    戻り値 dict：bp, der, sq, mwi, thr1（標本ごと）, qrs（R 波の添字）"""
    lp = lfilter([1, 0, 0, 0, 0, 0, -2, 0, 0, 0, 0, 0, 1], [1, -2, 1], x) / 36          # y(n)=2y(n−1)−y(n−2)+x(n)−2x(n−6)+x(n−12)
    # 高域通過＝全域通過（16 標本の遅れ）から 32 標本の移動平均を引く：p(n)=p(n−1)+x(n)−x(n−32)、y(n)=32x(n−16)−p(n)（÷32）
    hp = np.r_[np.zeros(16), lp[:-16]] - lfilter(np.ones(32) / 32, [1], lp)
    bp = np.r_[hp[PT_DELAY_BP:], np.zeros(PT_DELAY_BP)]
    der = np.convolve(bp, np.array([1, 2, 0, -2, -1]) / 8 * fs, "same")                 # (1/8T)[−x(n−2)−2x(n−1)+2x(n+1)+x(n+2)]
    sq = der ** 2
    W = int(0.150 * fs)                                                                  # 30 標本（150 ms）
    mwi = np.convolve(sq, np.ones(W) / W, "same")
    # 適応しきい値（移動窓積分の波形の上）
    pk, _ = find_peaks(mwi, distance=int(0.2 * fs))                                      # 200 ms の不応期
    L = 2 * fs
    spki = mwi[:L].max() / 3; npki = mwi[:L].mean() / 2
    thr1 = np.zeros(len(x)); qrs = []; slopes = []; rr = []; noise_pk = []
    last_i = 0
    def slope_at(i):
        a, b = max(0, i - W), i + 1
        return np.abs(der[a:b]).max()
    for p in pk:
        th1 = npki + 0.25 * (spki - npki); th2 = 0.5 * th1
        thr1[last_i:p + 1] = th1; last_i = p + 1
        # 探し戻し：平均 RR の 166 % を過ぎても QRS が無ければ、THRESHOLD I2 を超える最大の山を QRS とする
        if len(rr) >= 2 and qrs and p - qrs[-1] > 1.66 * np.mean(rr[-8:]):
            cand = [q for q in noise_pk if q > qrs[-1] + int(0.2 * fs) and mwi[q] > th2]
            if cand:
                q = max(cand, key=lambda q: mwi[q])
                rr.append(q - qrs[-1]); qrs.append(q); slopes.append(slope_at(q))
                spki = 0.25 * mwi[q] + 0.75 * spki
                noise_pk = [c for c in noise_pk if c > q]
                th1 = npki + 0.25 * (spki - npki); th2 = 0.5 * th1
        if mwi[p] > th1:
            if qrs and p - qrs[-1] < 0.36 * fs and slope_at(p) < 0.5 * slopes[-1]:   # 360 ms 以内で傾きが半分未満は T 波
                npki = 0.125 * mwi[p] + 0.875 * npki; noise_pk.append(p); continue
            if qrs: rr.append(p - qrs[-1])
            qrs.append(p); slopes.append(slope_at(p))
            spki = 0.125 * mwi[p] + 0.875 * spki
        else:
            npki = 0.125 * mwi[p] + 0.875 * npki; noise_pk.append(p)
    thr1[last_i:] = npki + 0.25 * (spki - npki)
    # R 波の位置：積分の山の前後 100 ms で、帯域通過の波形の絶対値が最大の点
    R = []
    for q in qrs:
        a, b = max(0, q - int(0.1 * fs)), min(len(x), q + int(0.1 * fs))
        R.append(a + int(np.argmax(np.abs(bp[a:b]))))
    return dict(bp=bp, der=der, sq=sq, mwi=mwi, thr1=thr1, qrs=np.array(qrs, int), R=np.array(R, int))


def fixed_threshold(x, fs=200):
    """比べる単純な方法：原波形が最初の 2 秒の最大値の 60 % を超えた山（200 ms の不応期）。"""
    pk, _ = find_peaks(x, height=0.6 * x[:2 * fs].max(), distance=int(0.2 * fs))
    return pk


def score(true_t, det_t, tol=0.075, span=None):
    """R 波の真の時刻と検出の時刻を ±75 ms（幅 150 ms）で 1 対 1 に照合し、TP・FN・FP を返す。
    照合は全体で行い、数えるのは span=(t0, t1) の中だけ（記録の端は除く）。"""
    true_t = np.asarray(true_t, float); det = np.sort(np.asarray(det_t, float))
    used = np.zeros(len(det), bool); hit = np.zeros(len(true_t), bool)
    for i, r in enumerate(true_t):
        if not len(det): break
        j = int(np.argmin(np.abs(det - r)))
        if abs(det[j] - r) <= tol and not used[j]: used[j] = True; hit[i] = True
    s0, s1 = span or (-np.inf, np.inf)
    it = (true_t >= s0) & (true_t <= s1); idt = (det >= s0) & (det <= s1)
    tp = int((hit & it).sum()); fn = int((~hit & it).sum()); fp = int((~used & idt).sum())
    return tp, fn, fp


def k1_figs(out):
    plt = dp._plt(); fs = 200
    # ── 図 1：心電図の成分と雑音の周波数帯（概念図） ──
    rows = [("電源の雑音", 49, 51, dp.AUX), ("筋電", 10, 100, dp.AUX), ("QRS 波", 5, 15, dp.INK), ("P 波・T 波", 0.5, 8, dp.INK), ("基線の揺れ", 0.05, 0.5, dp.AUX)]
    fig, ax = plt.subplots(figsize=(7.2, 2.9)); ax._hbar = True
    ax.axvspan(5, 15, color=dp.EST, alpha=.16, lw=0, gid="band")
    ax.text(8.7, 4.62, "QRS 波のエネルギーが集まる帯（約 5〜15 Hz）", ha="center", va="bottom", fontsize=9, color=dp.INK)
    for k, (lab, a, b, c) in enumerate(rows[::-1]):
        ax.barh(k, b - a, left=a, height=dp.bar_width(), color=c, alpha=.85 if c == dp.INK else .55, ec="none")
    ax.set_yticks(range(len(rows)), [r[0] for r in rows[::-1]]); ax.tick_params(axis="y", length=0)
    ax.set_xscale("log"); ax.set_xlim(0.03, 150); ax.set_ylim(-.6, 5.1)
    ax.set_xticks([0.1, 0.5, 1, 5, 10, 15, 50, 100], ["0.1", "0.5", "1", "5", "10", "15", "50", "100"])
    ax.set_xlabel("周波数 [Hz]"); ax.spines["left"].set_visible(False)
    dp.finish(fig, "心電図の成分と雑音の周波数帯の概念図", 1)
    dp.save(fig, out / "k1_fa", dpi=DPI)

    # ── 1 例（雑音の強さ k = 1）：図 2 の段の波形と 図 3A ──
    rng = np.random.default_rng(SEED)
    t, ecg, rt = ecgsyn(60, hr=72, fs=fs, rng=rng)
    x = ecg + ecg_noise(t, 1.0, rng)
    r = pan_tompkins(x, fs)
    a, b = int(20 * fs), int(25 * fs); tt = t[a:b]
    sel = (r["qrs"] >= a) & (r["qrs"] < b)
    panels = [("A", "雑音を足した心電図 [mV]", x), ("B", "帯域通過（約 5〜12 Hz） [mV]", r["bp"]), ("C", "微分 [mV/s]", r["der"]),
              ("D", "二乗 [(mV/s)²]", r["sq"]), ("E", "移動窓積分（150 ms）としきい値 [(mV/s)²]", r["mwi"])]
    fig, axs = plt.subplots(5, 1, figsize=(7.2, 6.6), sharex=True)
    for ax, (L, lab, y) in zip(axs, panels):
        yy = y[a:b]
        ax.plot(tt, yy, color=dp.INK, lw=1.2)
        if L == "E":
            ax.plot(tt, r["thr1"][a:b], color=dp.EST, lw=1.4, ls=(0, (4, 2)), label="しきい値 THRESHOLD I1")
            q = r["qrs"][sel]; ax.plot(t[q], r["mwi"][q], "o", ms=5, mfc="white", mec=dp.EST, mew=1.4, ls="None", label="QRS と判定した山")
            dp.legend_top(ax)
        dp.fit23(ax, yy)
        ax._ytop = lab; dp.panel_label(ax, L, lab); ax._ytop = lab
        ax.margins(x=0)
    axs[-1].set_xlabel("時間 [s]"); axs[-1].set_xlim(tt[0], tt[-1])
    dp.finish(fig, "Pan–Tompkins の各段の波形（合成心電図・5 秒）", 2)
    fig.subplots_adjust(hspace=.75)
    dp.save(fig, out / "k1_fb", dpi=DPI)

    # ── 図 3：雑音の強さ別の感度と陽性的中率 ──
    levels = [0, 0.5, 1, 1.5, 2, 2.5, 3]
    n_rec, dur = 20, 120
    res = {"pt": {"se": [], "ppv": []}, "fx": {"se": [], "ppv": []}, "snr": [], "beats": []}
    rng = np.random.default_rng(SEED + 1)
    recs = []
    for i in range(n_rec):
        hr = rng.uniform(55, 100)
        recs.append((ecgsyn(dur, hr=hr, fs=fs, rng=rng), int(rng.integers(1e9))))
    for k in levels:
        tot = {"pt": np.zeros(3), "fx": np.zeros(3)}; snr = []; nb = 0
        for (tt_, e, rt_), s in recs:
            g = np.random.default_rng(s + int(k * 100))
            nz = ecg_noise(tt_, k, g); xx = e + nz
            if k > 0: snr.append(10 * np.log10(np.mean((e - e.mean()) ** 2) / np.mean(nz ** 2)))
            rp = pan_tompkins(xx, fs); sp = (1.0, tt_[-1] - 1.0); tot["pt"] += score(rt_, tt_[rp["R"]], span=sp)
            tot["fx"] += score(rt_, tt_[fixed_threshold(xx, fs)], span=sp); nb += int(((rt_ >= sp[0]) & (rt_ <= sp[1])).sum())
        for m in ("pt", "fx"):
            tp, fn, fp = tot[m]; res[m]["se"].append(100 * tp / (tp + fn)); res[m]["ppv"].append(100 * tp / (tp + fp) if tp + fp else 0)
        res["snr"].append(float(np.mean(snr)) if snr else None); res["beats"].append(nb)
    RESULTS["k1"] = dict(levels=levels, **res, n_rec=n_rec, dur=dur)
    # 1 例の照合（図 3A の区間）
    sp = (1.0, t[-1] - 1.0); sc_pt = score(rt, t[r["R"]], span=sp); sc_fx = score(rt, t[fixed_threshold(x, fs)], span=sp)
    RESULTS["k1"]["example"] = dict(pt=sc_pt, fx=sc_fx, beats=len(rt))

    fig = plt.figure(figsize=(7.2, 5.0)); gs = fig.add_gridspec(2, 2, height_ratios=[1, 1.15])
    ax = fig.add_subplot(gs[0, :])
    a, b = int(30 * fs), int(40 * fs); tt = t[a:b]
    ax.plot(tt, x[a:b], color=dp.INK, lw=1.1)
    tr = rt[(rt >= tt[0]) & (rt < tt[-1])]
    ax.plot(tr, np.interp(tr, t, x) + 0.35, "v", ms=6, mfc=dp.INK, mec=dp.INK, ls="None", label="R 波の正しい時刻")
    rr_ = r["R"][(r["R"] >= a) & (r["R"] < b)]
    ax.plot(t[rr_], x[rr_], "o", ms=6, mfc="none", mec=dp.EST, mew=1.5, ls="None", label="Pan–Tompkins の検出")
    fx = fixed_threshold(x, fs); fx = fx[(fx >= a) & (fx < b)]
    ax.plot(t[fx], x[fx] - 0.35, "x", ms=6, mew=1.5, color=dp.AUX, ls="None", label="単純なしきい値の検出")
    dp.legend_top(ax, ncol=3); ax.set_xlim(tt[0], tt[-1]); dp.fit23(ax, np.r_[x[a:b], np.interp(tr, t, x) + .35, x[fx] - .35] if len(fx) else x[a:b])
    ax.set_xlabel("時間 [s]"); dp.ylabel_top(ax, "[mV]"); dp.panel_label(ax, "A", "")
    snr = np.array([s if s is not None else np.nan for s in res["snr"]])
    xs = np.arange(len(levels))
    for j, (key, lab) in enumerate((("se", "感度"), ("ppv", "陽性的中率"))):
        ax = fig.add_subplot(gs[1, j])
        ax.plot(xs, res["pt"][key], "-o", color=dp.INK, ms=4.5, label="Pan–Tompkins")
        ax.plot(xs, res["fx"][key], "-s", color=dp.EST, ms=4.5, mfc="white", label="単純なしきい値")
        ax.set_xticks(xs, ["なし"] + [dp.fmt(v, 0) for v in snr[1:]])
        ax.set_xlabel("雑音の強さ（SNR [dB]）"); dp.ylabel_top(ax, f"{lab} [%]")
        dp.fit23(ax, res["pt"][key] + res["fx"][key]); dp.panel_label(ax, "BC"[j], "")
        if j == 0: dp.legend_top(ax, ncol=1)
    dp.finish(fig, f"雑音の強さ別の QRS 検出の感度と陽性的中率（合成心電図 {n_rec} 本）", 3)
    fig.subplots_adjust(hspace=.85, wspace=.35)
    dp.save(fig, out / "k1_fc", dpi=DPI)


# ════════════════ k=2 Mukkamala（PTT と血圧） ════════════════

RHO, H_R, L_PATH = 1050.0, 0.1, 0.75            # 血の密度 [kg/m³]・壁の厚さ／半径・心臓から手首の道のり [m]
ALPHA_POP, ALPHA_SUBJ = 0.017, 0.021             # α [1/mmHg]：集団の仮の値と、この人の値（どちらもシミュレーションの仮定）
PWV80 = 6.0                                      # P = 80 mmHg の脈波伝播速度 [m/s]（仮定）


