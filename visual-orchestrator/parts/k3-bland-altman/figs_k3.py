# 元：/mnt/project-files/famous-papers/bio/make_figs.py L366-434（k3_figs：図 7・8・9）（2026-12-03 に写した切り出し。元が正。単体では動かない所がある）
def k3_figs(out):
    plt = dp._plt()
    # ── 図 7：相関が同じでも一致は違う（概念図、合成） ──
    rng = np.random.default_rng(SEED + 3)
    a = rng.uniform(200, 650, 30)
    b1 = a + rng.normal(0, 18, 30)
    b2 = 1.25 * a - 60 + rng.normal(0, 22, 30)
    fig, axs = plt.subplots(1, 2, figsize=(7.2, 3.3), sharex=True, sharey=True)
    for k, (ax, bb, name) in enumerate(zip(axs, (b1, b2), ("ほぼ一致", "比例してずれる"))):
        ax.plot([150, 800], [150, 800], color=dp.BASE, ls=dp.BASE_LS, lw=1.2, label="一致の線（y = x）")
        ax.plot(a, bb, "o", ms=4.5, mfc=dp.AUX, mec="white", mew=.5, ls="None")
        rr = np.corrcoef(a, bb)[0, 1]; d = bb - a
        ax.text(0.03, .97, f"r {rr:.2f}\n差の平均 {dp.fmt(d.mean(), 0, True)}", transform=ax.transAxes, ha="left", va="top", fontsize=9, color=dp.MUTE)
        ax.text(.97, .03, "点線は一致の線（y = x）", transform=ax.transAxes, ha="right", va="bottom", fontsize=8.5, color=dp.MUTE)
        ax.set_xlim(150, 800); ax.set_ylim(150, 800); ax.set_aspect("equal")
        ax.set_xlabel("方法 A の値 [単位]"); dp.ylabel_top(ax, "方法 B の値 [単位]"); dp.panel_label(ax, "AB"[k], name)
        RESULTS.setdefault("k3_concept", []).append(dict(r=float(rr), mean_diff=float(d.mean())))
    dp.finish(fig, "相関係数が同じでも一致の程度が違う 2 例の概念図", 7)
    fig.subplots_adjust(wspace=.3)
    dp.save(fig, out / "k3_fa", dpi=DPI)

    # ── 図 8：実データの散布図と、人ごとの差 ──
    D = np.array(BA_TABLE, float); w1, m1 = D[:, 0], D[:, 2]
    r = float(np.corrcoef(w1, m1)[0, 1]); d = w1 - m1; mean = (w1 + m1) / 2
    st = dp.error_stats(d)
    fig, axs = plt.subplots(1, 2, figsize=(7.2, 3.3), gridspec_kw=dict(width_ratios=[1, 1.15]))
    ax = axs[0]
    ax.plot([100, 750], [100, 750], color=dp.BASE, ls=dp.BASE_LS, lw=1.2, label="一致の線（y = x）")
    ax.plot(w1, m1, "o", ms=5, mfc=dp.AUX, mec="white", mew=.5, ls="None")
    ax.text(.97, .03, "点線は一致の線（y = x）", transform=ax.transAxes, ha="right", va="bottom", fontsize=8.5, color=dp.MUTE)
    ax.text(0.03, .97, f"r {r:.2f}（n = 17 人）", transform=ax.transAxes, ha="left", va="top", fontsize=9, color=dp.MUTE)
    ax.set_xlim(100, 750); ax.set_ylim(100, 750); ax.set_aspect("equal")
    ax.set_xlabel("Wright の PEFR [l/min]"); dp.ylabel_top(ax, "mini Wright の PEFR [l/min]"); dp.panel_label(ax, "A", "")
    ax = axs[1]; order = np.argsort(mean)
    ax.axhline(0, color=dp.MUTE, lw=dp.LW_ZERO)
    ax.vlines(np.arange(17), 0, d[order], color=dp.AUX, lw=2.2)
    ax.plot(np.arange(17), d[order], "o", ms=4, color=dp.AUX, ls="None")
    ax.axhline(st["ME"], color=dp.INK, lw=1.2)
    ax.text(.99, .03, f"黒の線は差の平均（{dp.fmt(st['ME'])}）", transform=ax.transAxes, ha="right", va="bottom", fontsize=8.5, color=dp.INK)
    ax.set_xticks([0, 4, 8, 12, 16], ["1", "5", "9", "13", "17"]); ax.set_xlim(-1, 17)
    ax.set_xlabel("平均の小さい順の人 [番目]"); dp.ylabel_top(ax, "差（Wright − mini） [l/min]"); dp.panel_label(ax, "B", "")
    dp.fit23(ax, d)
    dp.finish(fig, "Wright と mini Wright の最大呼気流量の散布図と人ごとの差", 8)
    fig.subplots_adjust(wspace=.4)
    dp.save(fig, out / "k3_fb", dpi=DPI)

    # ── 図 9：Bland–Altman 図（dp.fig_error_dist） ──
    fig, st9 = dp.fig_error_dist(d, mean, unit="l/min", what="Wright − mini", count_label="人数 [人]", bins=np.arange(-120, 121, 20),
                                 caption="Wright と mini Wright の差のヒストグラムと Bland–Altman 図（17 人）", no=9)
    ax = fig.axes[1]
    ax.lines[0].set_markersize(5.5); ax.lines[0].set_alpha(1); ax.set_ylim(-115, 115)   # 17 点なので点を大きく、範囲に全点を入れる
    for t_ in ax.texts:
        if t_.get_text().startswith("±1.96"): t_.set_position((1, .03)); t_.set_va("bottom")
    ax.set_xlabel("2 つの測定器の平均 [l/min]")
    fig.axes[0].set_xlabel("差（Wright − mini） [l/min]"); fig.axes[0].set_ylim(0, 7.5)
    dp.save(fig, out / "k3_fc", dpi=DPI)
    # 反復の再現性（論文の値の確かめ）：同じ測定器の 1 回目と 2 回目の差の SD
    rep = {nm: float(np.std(D[:, i] - D[:, i + 1], ddof=1)) for nm, i in (("wright", 0), ("mini", 2))}
    RESULTS["k3"] = dict(r=r, ME=st["ME"], SD=st["SD"], LoA196=st["LoA"], LoA2=(st["ME"] - 2 * st["SD"], st["ME"] + 2 * st["SD"]),
                         outside=st9["outside"], rep_sd=rep, rep_coef={k: 2 * v for k, v in rep.items()},
                         dmin=float(d.min()), dmax=float(d.max()), concept=RESULTS.get("k3_concept"))


# ════════════════ 入口の挿絵（SVG → PNG） ════════════════

C = dict(ink="#18212d", gray="#5b6370", acc="#c8571b", blue="#1f4e8c", green="#0f7b6c", light="#e9edf3",
         skin="#f1c7a5", skin2="#e0ad89", hair="#3b2a20", wood="#c89b6d", wood2="#a87b50", white="#ffffff")


