# 元：/mnt/project-files/famous-papers/robot/make_figs.py L184-420（slam_sim・k9_fa/fb/fc。共通の部品は k8-kalman/figs_k8.py の頭）（2026-12-03 に写した切り出し。元が正。単体では動かない所がある）
def wrap(a):
    return (a + np.pi) % (2 * np.pi) - np.pi


def slam_controls(p):
    """長方形の経路（直進と 90° の左折）を、速さ v と角速度 ω の列にする。"""
    dt, v = p["dt"], p["v"]
    L, W = p["side"]
    turn_T = 3.0; w_turn = (np.pi / 2) / turn_T
    seq = []
    for seg in [L, W, L, W] * 3:
        seq += [(v, 0.0)] * int(round(seg / (v * dt)))
        seq += [(0.0, w_turn)] * int(round(turn_T / dt))
    lap = len(seq) // 3
    n = int(lap * p["laps"])
    return np.array(seq[:n]), lap


def move(s, u, dt):
    x, y, th = s
    v, w = u
    return np.array([x + v * dt * np.cos(th), y + v * dt * np.sin(th), wrap(th + w * dt)])


def slam_sim(seed=SEED_SLAM, **kw):
    p = {**SL, **kw}
    rng = np.random.default_rng(seed)
    U, lap = slam_controls(p)
    dt, n = p["dt"], len(U)
    NL = len(LMS)
    Qu = np.diag([p["sig_v"] ** 2, p["sig_w"] ** 2])
    Rz = np.diag([p["sig_r"] ** 2, p["sig_b"] ** 2])
    s_true = np.array([*p["start"], 0.0])
    s_odo = s_true.copy()
    mu = s_true.copy(); P = np.diag([1e-6, 1e-6, 1e-6])
    idx = {}  # 目印の番号 → 状態の中の位置
    T, O, E, Pr = [s_true.copy()], [s_odo.copy()], [mu[:3].copy()], [P[:3, :3].copy()]
    snaps = {}
    seen_at = np.full(NL, -1)
    closure = None
    for k in range(n):
        u = U[k]
        # 真の動きは指令どおり。オドメトリ（車輪の回転）の読みには雑音が乗る
        s_true = move(s_true, u, dt)
        um = u + rng.normal(0, [p["sig_v"], p["sig_w"]])
        s_odo = move(s_odo, um, dt)
        # ── 予測（EKF）
        th = mu[2]; v, w = um
        mu[:3] = move(mu[:3], um, dt)
        Fx = np.array([[1, 0, -v * dt * np.sin(th)], [0, 1, v * dt * np.cos(th)], [0, 0, 1]])
        Fu = np.array([[dt * np.cos(th), 0], [dt * np.sin(th), 0], [0, dt]])
        P[:3, :3] = Fx @ P[:3, :3] @ Fx.T + Fu @ Qu @ Fu.T
        P[:3, 3:] = Fx @ P[:3, 3:]; P[3:, :3] = P[:3, 3:].T
        # ── 観測（距離と方位、届く範囲 rmax）
        if k % p["obs_every"] == 0:
            for j, L in enumerate(LMS):
                d = L - s_true[:2]; r_ = np.hypot(*d)
                if r_ > p["rmax"]:
                    continue
                zr = r_ + rng.normal(0, p["sig_r"]); zb = wrap(np.arctan2(d[1], d[0]) - s_true[2] + rng.normal(0, p["sig_b"]))
                if j not in idx:  # 初めて見た目印を状態に足す
                    a = wrap(zb + mu[2])
                    lm = mu[:2] + zr * np.array([np.cos(a), np.sin(a)])
                    Gs = np.array([[1, 0, -zr * np.sin(a)], [0, 1, zr * np.cos(a)]])
                    Gz = np.array([[np.cos(a), -zr * np.sin(a)], [np.sin(a), zr * np.cos(a)]])
                    m = len(mu)
                    Pn = np.zeros((m + 2, m + 2)); Pn[:m, :m] = P
                    Pn[m:, :m] = Gs @ P[:3, :m]; Pn[:m, m:] = Pn[m:, :m].T
                    Pn[m:, m:] = Gs @ P[:3, :3] @ Gs.T + Gz @ Rz @ Gz.T
                    mu = np.r_[mu, lm]; P = Pn; idx[j] = m; seen_at[j] = k
                    continue
                if closure is None and seen_at[j] < lap * 0.1 and k > lap * 0.5:  # 最初に見た目印にまた出会う＝ループを閉じる
                    closure = k
                    snaps["before"] = (k, mu.copy(), P.copy(), dict(idx), np.array(T), np.array(E))
                i = idx[j]
                d = mu[i:i + 2] - mu[:2]; q = d @ d; sq = np.sqrt(q)
                zh = np.array([sq, wrap(np.arctan2(d[1], d[0]) - mu[2])])
                Hs = np.array([[-d[0] / sq, -d[1] / sq, 0], [d[1] / q, -d[0] / q, -1]])
                Hl = np.array([[d[0] / sq, d[1] / sq], [-d[1] / q, d[0] / q]])
                H = np.zeros((2, len(mu))); H[:, :3] = Hs; H[:, i:i + 2] = Hl
                S = H @ P @ H.T + Rz; K = P @ H.T @ np.linalg.inv(S)
                nu = np.array([zr, zb]) - zh; nu[1] = wrap(nu[1])
                mu = mu + K @ nu; mu[2] = wrap(mu[2])
                P = (np.eye(len(mu)) - K @ H) @ P; P = (P + P.T) / 2
            if closure is not None and "after" not in snaps and k >= closure + 5 * p["obs_every"]:
                snaps["after"] = (k, mu.copy(), P.copy(), dict(idx), np.array(T + [s_true]), np.array(E + [mu[:3]]))
        if k == lap // 2:
            snaps["early"] = (k, mu.copy(), P.copy(), dict(idx), np.array(T + [s_true]), np.array(E + [mu[:3]]))
        T.append(s_true.copy()); O.append(s_odo.copy()); E.append(mu[:3].copy()); Pr.append(P[:3, :3].copy())
    return dict(p=p, T=np.array(T), O=np.array(O), E=np.array(E), Pr=np.array(Pr), mu=mu, P=P, idx=idx,
                snaps=snaps, closure=closure, lap=lap, n=n, seen_at=seen_at)


def ell(ax, m, C, color, lw=1.1, nsig=2.0, ls="-"):
    w, V = np.linalg.eigh(C); w = np.clip(w, 1e-12, None)
    ang = np.degrees(np.arctan2(V[1, 1], V[0, 1]))
    ax.add_patch(Ellipse(m, 2 * nsig * np.sqrt(w[1]), 2 * nsig * np.sqrt(w[0]), angle=ang, fill=False, ec=color, lw=lw, ls=ls))


def room(ax):
    ax.add_patch(Rectangle((0, 0), 8, 6, fill=False, ec=MUTE, lw=.8, gid="band"))
    ax.set_aspect("equal"); ax.set_xlim(-0.2, 8.2); ax.set_ylim(-0.2, 6.2)
    ax.set_xticks([0, 2, 4, 6, 8]); ax.set_yticks([0, 2, 4, 6])


def k9_fa(out):
    """図 25：鶏と卵（位置と地図）を、1 つの状態と共分散でまとめて解く考え方。"""
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 3.3), gridspec_kw=dict(width_ratios=[1.1, 1]))
    for a in (a1, a2):
        a.axis("off")
    a1.set_xlim(0, 10); a1.set_ylim(0, 7)
    box(a1, 5, 6.0, 8.6, 1.2, "地図が分かれば、自分の位置が分かる", ec=AUX, fs=10.5)
    box(a1, 5, 1.0, 8.6, 1.2, "位置が分かれば、地図が作れる", ec=GRAY, fs=10.5)
    arrow(a1, (8.0, 5.35), (8.0, 1.65), INK, rad=-0.35)
    arrow(a1, (2.0, 1.65), (2.0, 5.35), INK, rad=-0.35)
    a1.text(5, 3.5, "どちらも最初は分からない\n→ 同時に推定する（SLAM）", ha="center", va="center", fontsize=10.5,
            color=INK, fontweight="bold", linespacing=1.6)
    dp.panel_label(a1, "A", "問題")
    # B：状態と共分散の形
    a2.set_xlim(0, 10); a2.set_ylim(0, 7)
    x0, y0, c = 2.3, 0.6, 1.2
    labels = ["ロボット", "目印 1", "目印 2", "目印 3"]
    for i in range(4):
        for j in range(4):
            fc = EST if (i == 0 or j == 0) else AUX
            alpha = 1.0 if i == j else 0.3  # 対角でない所＝相関（薄い色）
            a2.add_patch(Rectangle((x0 + j * c, y0 + (3 - i) * c), c * .94, c * .94, fc=fc, ec="none", alpha=alpha))
    for i, lab in enumerate(labels):
        a2.text(x0 - .2, y0 + (3 - i) * c + c * .47, lab, ha="right", va="center", fontsize=9.5, color=INK)
    a2.text(x0 + 2 * c, y0 + 4 * c + .35, "共分散 P（状態どうしの相関）", ha="center", fontsize=10, color=INK)
    a2.annotate("ロボットと\n目印の相関", xy=(x0 + 4 * c - .05, y0 + 3.47 * c), xytext=(x0 + 4 * c + .35, y0 + 3.47 * c),
                ha="left", va="center", fontsize=9, color=MUTE, arrowprops=dict(arrowstyle="-", color=MUTE, lw=.8))
    a2.annotate("目印どうしの\n相関", xy=(x0 + 4 * c - .05, y0 + 1.47 * c), xytext=(x0 + 4 * c + .35, y0 + 1.47 * c),
                ha="left", va="center", fontsize=9, color=MUTE, arrowprops=dict(arrowstyle="-", color=MUTE, lw=.8))
    a2.text(x0 + 2 * c, y0 - .25, "対角でない所（薄い色）を捨てずに持つ", ha="center", va="top", fontsize=9.5, color=INK)
    dp.panel_label(a2, "B", "考え方")
    a2.set_ylim(-1.0, 7)
    dp.finish(fig, "SLAM の問題と、位置と地図を 1 つの状態で扱う考え方の概念図", 25)
    dp.save(fig, out / "k9_fa", dpi=DPI)


def k9_fb(out, r):
    """図 26：位置と地図の不確かさ（2σ の楕円）が同時に育ち、ループを閉じると縮む。"""
    fig, axs = plt.subplots(1, 3, figsize=(7.2, 2.75), sharey=True)
    names = [("early", "A 半周"), ("before", "B ループを閉じる直前"), ("after", "C 閉じた直後")]
    dt = r["p"]["dt"]
    info = {}
    for ax, (key, lab) in zip(axs, names):
        k, mu, P, idx, Tt, Ee = r["snaps"][key]
        room(ax)
        ax.plot(Tt[:, 0], Tt[:, 1], color=INK, lw=1.4)
        ax.plot(Ee[:, 0], Ee[:, 1], color=EST, lw=1.4)
        ax.plot(LMS[:, 0], LMS[:, 1], "s", ms=3.2, mfc=INK, mec=INK, ls="None")
        for j, i in idx.items():
            ell(ax, mu[i:i + 2], P[i:i + 2, i:i + 2], AUX, lw=1.0)
        ell(ax, mu[:2], P[:2, :2], EST, lw=1.6)
        ax.plot(*mu[:2], "o", ms=4, color=EST, ls="None")
        dp.panel_label(ax, "", "")
        ax.text(0, 1.03, lab + f"（{k * dt:.0f} 秒）", transform=ax.transAxes, ha="left", va="bottom", fontsize=9.5, color=INK)
        ax.set_xlabel("x [m]")
        lmsd = [np.sqrt(np.trace(P[i:i + 2, i:i + 2]) / 2) for i in idx.values()]
        info[key] = dict(t=k * dt, robot_sd=float(np.sqrt(np.trace(P[:2, :2]) / 2)), lm_sd_max=float(max(lmsd)),
                         lm_sd_mean=float(np.mean(lmsd)), n_lm=len(idx))
    dp.ylabel_top(axs[0], "y [m]")
    axs[0].texts[-1].set_position((0, 1.13))
    from matplotlib.lines import Line2D
    hs = [Line2D([], [], color=INK, lw=1.4), Line2D([], [], color=EST, lw=1.4), Line2D([], [], color=EST, lw=1.6, marker="o", ms=0, ls="None"),
          Line2D([], [], color=AUX, lw=1.0), Line2D([], [], color=INK, marker="s", ms=4, ls="None")]
    fig = dp.finish(fig, "自己位置と地図の不確かさの変化（2σ の楕円、EKF-SLAM のシミュレーション）", 26)
    H = fig.get_size_inches()[1]
    fig.subplots_adjust(top=1 - .62 / H)
    fig.legend([hs[0], hs[1], Line2D([], [], marker="o", ms=8, mfc="none", mec=EST, mew=1.6, ls="None"), hs[3], hs[4]],
               ["真の軌跡", "推定の軌跡", "ロボットの楕円", "目印の楕円", "目印の真の位置"],
               loc="upper right", bbox_to_anchor=(.995, 1.0), ncol=5, fontsize=8.2, handlelength=1.8, columnspacing=.9, frameon=False)
    dp.save(fig, out / "k9_fb", dpi=DPI)
    return info


def k9_fc(out, r):
    """図 27：A 真の軌跡・推測航法・SLAM、B 位置の誤差の時系列とループを閉じた時刻。"""
    T, O, E = r["T"], r["O"], r["E"]
    dt = r["p"]["dt"]; t = np.arange(len(T)) * dt
    eo = np.hypot(*(O[:, :2] - T[:, :2]).T); es = np.hypot(*(E[:, :2] - T[:, :2]).T)
    R_o, R_s = rmse(eo), rmse(es)
    kc = r["closure"]
    w = 3.0  # ループを閉じる前後 3 秒の SLAM の誤差
    pre = float(es[int(kc - w / dt):kc + 1].mean()); post = float(es[kc + 1:int(kc + w / dt) + 1].mean())
    sdx = np.sqrt((r["Pr"][:, 0, 0] + r["Pr"][:, 1, 1]) / 2)
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 3.2), gridspec_kw=dict(width_ratios=[1, 1.15]))
    room(a1)
    a1.plot(T[:, 0], T[:, 1], color=INK, lw=2.0, label="真の軌跡")
    a1.plot(O[:, 0], O[:, 1], color=AUX, ls=dp.AUX_LS, lw=1.4, label="推測航法")
    a1.plot(E[:, 0], E[:, 1], color=EST, lw=1.4, label="SLAM")
    lm_est = np.array([r["mu"][r["idx"][j]:r["idx"][j] + 2] for j in sorted(r["idx"])])
    a1.plot(LMS[:, 0], LMS[:, 1], "s", ms=3.5, mfc=INK, mec=INK, ls="None")
    a1.plot(lm_est[:, 0], lm_est[:, 1], "x", ms=5, color=EST, mec=EST, mew=1.4, ls="None")
    a1.legend(loc="lower left", bbox_to_anchor=(0, 1.02), ncol=3, fontsize=8.6, borderaxespad=0, handlelength=2.0, columnspacing=.8)
    a1.set_xlabel("x [m]"); dp.ylabel_top(a1, "y [m]"); a1.texts[-1].set_position((0, 1.12))
    a1.set_ylim(-0.2, 6.2)
    a2.plot(t, eo, color=AUX, ls=dp.AUX_LS, lw=1.4, label=f"推測航法（RMSE {dp.fmt(R_o, 2)} m）")
    a2.plot(t, es, color=EST, lw=1.6, label=f"SLAM（RMSE {dp.fmt(R_s, 2)} m）")
    a2.plot(t, 2 * sdx, color=INK, lw=.9, ls=(0, (1, 1.5)), label="SLAM の 2σ")
    a2.axvline(kc * dt, color=MUTE, lw=.9)
    a2.text(kc * dt, 0.97, " ループを閉じる", transform=a2.get_xaxis_transform(), fontsize=8.5, color=MUTE, va="top", ha="right")
    a2.legend(loc="lower right", bbox_to_anchor=(1, 1.02), ncol=1, fontsize=8.6, borderaxespad=0, handlelength=2.2)
    a2.set(xlabel="時刻 [s]", xlim=(0, t[-1])); dp.ylabel_top(a2, "位置の誤差 [m]")
    dp.fit23(a2, np.r_[eo, es]); a2.set_ylim(0, a2.get_ylim()[1])
    for ax, L in ((a1, "A"), (a2, "B")):
        ax.text(0, 1.24, L, transform=ax.transAxes, ha="left", va="bottom", fontsize=11, fontweight="bold", color=INK)
    dp.finish(fig, "推測航法と EKF-SLAM の位置の誤差の比較（1.3 周、目印 12 個）", 27)
    dp.save(fig, out / "k9_fc", dpi=DPI)
    return dict(rmse_odo=R_o, rmse_slam=R_s, end_odo=float(eo[-1]), end_slam=float(es[-1]), max_odo=float(eo.max()),
                closure_t=kc * dt, pre=pre, post=post, sd_pre=float(sdx[kc]), sd_post=float(sdx[kc + int(w / dt)]),
                lm_err=float(np.mean(np.hypot(*(lm_est - LMS[sorted(r['idx'])]).T))), T=t[-1], lap_t=r["lap"] * dt)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(Path(__file__).resolve().parent / "img"))
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    r8 = kf_sim()
    k8_fa(out)
    b8 = k8_fb(out, r8)
    c8 = k8_fc(out, r8)
    print("k8 b:", {k: round(float(v), 3) for k, v in b8.items()})
    print("k8 c:", {k: round(float(v), 3) for k, v in c8.items()})
    r9 = slam_sim()
    k9_fa(out)
    b9 = k9_fb(out, r9)
    c9 = k9_fc(out, r9)
    print("k9 b:", {k: {kk: round(vv, 3) for kk, vv in v.items()} for k, v in b9.items()})
    print("k9 c:", {k: round(float(v), 3) for k, v in c9.items()})


if __name__ == "__main__":
    main()
