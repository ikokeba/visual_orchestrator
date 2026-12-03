# 元：/mnt/project-files/famous-papers/bio/make_figs.py L252-365（ptt_model・k2_figs。共通の部品は k1-pan-tompkins/figs_k1.py の頭）（2026-12-03 に写した切り出し。元が正。単体では動かない所がある）
def ptt_model(P, alpha, pwv80=PWV80, L=L_PATH):
    """Moens–Korteweg：PWV = √(E·h / (2r·ρ))、E = E0·exp(αP)。PTT = L / PWV [s]。"""
    E80 = pwv80 ** 2 * 2 * RHO / H_R; E0 = E80 / np.exp(alpha * 80)
    E = E0 * np.exp(alpha * np.asarray(P, float))
    return L / np.sqrt(E * H_R / (2 * RHO)), E


def k2_figs(out):
    plt = dp._plt()
    # ── 図 4：PEP・PTT・PAT（概念図） ──
    fs = 1000; t = np.arange(-0.15, 0.65, 1 / fs)
    tt_, ee, rr_ = ecgsyn(6, hr=70, fs=fs, rng=np.random.default_rng(SEED))
    r0 = rr_[2]; ecg = np.interp(t + r0, tt_, ee)
    pep, ptt = 0.080, 0.150; foot = pep + ptt
    u = np.clip(t - foot, 0, None)
    ppg = (1 - np.exp(-u / 0.045)) * np.exp(-u / 0.30) + 0.18 * np.exp(-(t - foot - 0.33) ** 2 / (2 * 0.04 ** 2))
    ppg = ppg / ppg.max()
    fig, ax = plt.subplots(figsize=(7.2, 3.3))
    ax.plot(t * 1000, ecg / ecg.max() + 1.25, color=dp.INK, lw=1.6)
    ax.plot(t * 1000, ppg * 0.9, color=dp.AUX, lw=1.6)
    ax.text(600, 1.3, "心電図", fontsize=9.5, color=dp.INK, ha="right"); ax.text(600, 0.55, "手首の脈波", fontsize=9.5, color=dp.INK, ha="right")
    for xv in (0, pep * 1000, foot * 1000):
        ax.axvline(xv, color=dp.BASE, lw=1.0, ls=dp.BASE_LS)
    ax.text(0, 2.62, "R 波", ha="center", fontsize=9, color=dp.INK)
    ax.text(pep * 1000, 2.62, "大動脈弁が開く", ha="left", fontsize=9, color=dp.INK)
    ax.text(foot * 1000, 2.62, "脈波の立ち上がり", ha="left", fontsize=9, color=dp.INK)
    def span(x0, x1, y, lab, c):
        ax.annotate("", xy=(x1, y), xytext=(x0, y), arrowprops=dict(arrowstyle="<->", color=c, lw=1.6, shrinkA=0, shrinkB=0))
        ax.text((x0 + x1) / 2, y + 0.06, lab, ha="center", va="bottom", fontsize=9.5, color=dp.INK)
    span(0, pep * 1000, -0.25, "PEP", dp.MUTE)
    span(pep * 1000, foot * 1000, -0.25, "PTT", dp.EST)
    span(0, foot * 1000, -0.62, "PAT ＝ PEP ＋ PTT", dp.INK)
    ax.set_ylim(-0.8, 2.85); ax.set_xlim(-150, 650); ax.set_yticks([])
    ax.spines["left"].set_visible(False); ax._hbar = True
    ax.set_xlabel("R 波からの時間 [ms]")
    dp.finish(fig, "心電図と脈波で測る時間の区切りの概念図", 4)
    dp.save(fig, out / "k2_fa", dpi=DPI)

    # ── 図 5：E と PTT の血圧への依存（モデルの計算） ──
    P = np.linspace(40, 140, 200)
    fig, axs = plt.subplots(1, 2, figsize=(7.2, 3.1))
    for al, st, lab in ((ALPHA_POP, "main", f"α = {ALPHA_POP:.3f} /mmHg"), (ALPHA_SUBJ, "aux", f"α = {ALPHA_SUBJ:.3f} /mmHg")):
        s = dp._style(st); ptt_s, E = ptt_model(P, al)
        axs[0].plot(P, E / 1e3, color=s["color"], ls=s["ls"], lw=dp.LW_DATA, label=lab)
        axs[1].plot(P, ptt_s * 1000, color=s["color"], ls=s["ls"], lw=dp.LW_DATA, label=lab)
    axs[0].set_xlabel("血圧 P [mmHg]"); dp.ylabel_top(axs[0], "壁の弾性率 E [kPa]"); dp.panel_label(axs[0], "A", "")
    axs[1].set_xlabel("血圧 P [mmHg]"); dp.ylabel_top(axs[1], "PTT [ms]"); dp.panel_label(axs[1], "B", "")
    allE = np.r_[ptt_model(P, ALPHA_POP)[1], ptt_model(P, ALPHA_SUBJ)[1]] / 1e3; dp.fit23(axs[0], allE)
    allT = np.r_[ptt_model(P, ALPHA_POP)[0], ptt_model(P, ALPHA_SUBJ)[0]] * 1000; dp.fit23(axs[1], allT)
    dp.legend_top(axs[0], ncol=1)
    # 傾き（P = 80 mmHg のところ）
    pt = lambda p, al: ptt_model(p, al)[0] * 1000
    slope = {al: (pt(81, al) - pt(79, al)) / 2 for al in (ALPHA_POP, ALPHA_SUBJ)}
    RESULTS["k2_model"] = dict(ptt80=float(pt(80, ALPHA_POP)), ptt60=float(pt(60, ALPHA_POP)), ptt120=float(pt(120, ALPHA_POP)),
                               slope_pop=float(slope[ALPHA_POP]), slope_subj=float(slope[ALPHA_SUBJ]),
                               mmHg_per_ms_pop=float(1 / slope[ALPHA_POP]))
    dp.finish(fig, "Moens–Korteweg の式と E = E₀·exp(αP) から計算した PTT", 5)
    fig.subplots_adjust(wspace=.35)
    dp.save(fig, out / "k2_fb", dpi=DPI)

    # ── 図 6：較正 1 回の PTT 推定で拍ごとの DBP を追う ──
    rng = np.random.default_rng(SEED + 2)
    T = 600; hr = 70
    beats = np.cumsum(rng.normal(60 / hr, 0.03, int(T * hr / 60 * 1.3))); beats = beats[beats < T]
    tasks = [(120, 240, "暗算"), (360, 480, "寒冷昇圧")]
    def ramp(tb, a, b, amp, tau=15):
        up = 1 - np.exp(-np.clip(tb - a, 0, None) / tau); dn = np.where(tb > b, np.exp(-(tb - b) / (tau * 2)), 1)
        return amp * up * dn
    dbp = 72 + ramp(beats, 120, 240, 12) + ramp(beats, 360, 480, 22) + 1.5 * np.sin(2 * np.pi * 0.25 * beats) \
        + np.cumsum(rng.normal(0, 0.15, len(beats)))
    dbp = dbp - (dbp[:20].mean() - 72)
    ptt_true = ptt_model(dbp, ALPHA_SUBJ)[0]
    pep = 0.085 - 0.025 * ramp(beats, 120, 240, 1) / 1 - 0.006 * ramp(beats, 360, 480, 1)      # 暗算では交感神経で PEP が縮む（仮定）
    ptt_meas = ptt_true + rng.normal(0, 0.002, len(beats))                                   # 測定の時間の誤差 SD 2 ms
    pat_meas = ptt_true + pep + rng.normal(0, 0.002, len(beats))
    cal = beats < 30                                                                           # 最初の 30 秒の平均で 1 回だけ較正
    p_cal = dbp[cal].mean()
    def est(m):
        return p_cal - (2 / ALPHA_POP) * np.log(m / m[cal].mean())                            # BP = K1·ln(PTT) + K2、K1 = −2/α（集団の値）
    def sm(v, n=5): return uniform_filter1d(v, n, mode="nearest")                          # 5 拍の移動平均
    e_ptt, e_pat = sm(est(ptt_meas)), sm(est(pat_meas))
    ok = (beats > 30) & (np.arange(len(beats)) > 2) & (np.arange(len(beats)) < len(beats) - 3)
    def mets(e):
        err = e[ok] - dbp[ok]
        return dict(MAE=float(np.mean(np.abs(err))), ME=float(np.mean(err)), r=float(np.corrcoef(e[ok], dbp[ok])[0, 1]))
    base_mae = float(np.mean(np.abs(p_cal - dbp[ok])))
    RESULTS["k2_track"] = dict(n_beats=int(ok.sum()), ptt=mets(e_ptt), pat=mets(e_pat), base_MAE=base_mae, p_cal=float(p_cal),
                               dbp_range=(float(dbp.min()), float(dbp.max())), task_rise=(float(dbp[(beats > 200) & (beats < 240)].mean() - 72),
                                                                                         float(dbp[(beats > 440) & (beats < 480)].mean() - 72)))
    fig, ax = plt.subplots(figsize=(7.2, 3.2))
    dp._bands(ax, tasks, y=.03, va="bottom")
    ax.plot(beats, dbp, color=dp.INK, lw=dp.LW_DATA, label="真の DBP")
    ax.plot(beats, e_ptt, color=dp.EST, lw=1.3, label="PTT から推定")
    ax.plot(beats, e_pat, color=dp.AUX, lw=1.3, ls=dp.AUX_LS, label="PAT から推定")
    ax.axhline(p_cal, color=dp.BASE, ls=dp.BASE_LS, lw=1.3, label="較正の値のまま")
    m1, m2 = RESULTS["k2_track"]["ptt"], RESULTS["k2_track"]["pat"]
    ax.text(0.01, 0.97, f"PTT から推定　MAE {dp.fmt(m1['MAE'])} mmHg・r {m1['r']:.2f}\nPAT から推定　MAE {dp.fmt(m2['MAE'])} mmHg・r {m2['r']:.2f}",
            transform=ax.transAxes, ha="left", va="top", fontsize=9, color=dp.MUTE,
            bbox=dict(boxstyle="square,pad=.15", fc="white", ec="none", alpha=.9))
    dp.legend_top(ax, ncol=2); ax.set_xlim(0, T); ax.set_xlabel("時間 [s]"); dp.ylabel_top(ax, "拡張期血圧 DBP [mmHg]")
    dp.fit23(ax, np.r_[dbp, e_ptt, e_pat])
    dp.finish(fig, "較正 1 回の PTT と PAT による拍ごとの DBP の推定（模擬・600 秒）", 6)
    dp.save(fig, out / "k2_fc", dpi=DPI)


# ════════════════ k=3 Bland & Altman ════════════════

# 論文の表 1：最大呼気流量 PEFR [l/min]（Wright 1 回目・2 回目、mini Wright 1 回目・2 回目）
BA_TABLE = [(494, 490, 512, 525), (395, 397, 430, 415), (516, 512, 520, 508), (434, 401, 428, 444), (476, 470, 500, 500),
            (557, 611, 600, 625), (413, 415, 364, 460), (442, 431, 380, 390), (650, 638, 658, 642), (433, 429, 445, 432),
            (417, 420, 432, 420), (656, 633, 626, 605), (267, 275, 260, 227), (478, 492, 477, 467), (178, 165, 259, 268),
            (423, 372, 350, 370), (427, 421, 451, 443)]


