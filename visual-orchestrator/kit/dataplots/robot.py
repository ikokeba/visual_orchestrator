"""卓上ロボットの図（dataplots の仲間。同じ色・同じ書体・同じ検査）。計算は calc_robot.py。

  import dataplots as dp, robot as dr, calc_robot as cr
  fig, m = dr.fig_joint_tracking(t, {"肩": (指令, 実際), "ひじ": (…)}, caption="物をつかむ動作での関節角の追従")

| 見せたい関係 | 関数 |
|---|---|
| 関節の追従（指令と実際） | fig_joint_tracking(t, joints) |
| ステップ応答（立ち上がり・整定・行き過ぎ） | fig_step(t, y, target) |
| 手先の届く範囲と動かしやすさ | fig_workspace(定義) |
| 位置決め：繰り返し（AP・RP） | fig_pose_accuracy(points, command) |
| 位置決め：作業の範囲での誤差の偏り | fig_error_map(targets, errors) |
| 課題の成功率 | fig_success({条件: (成功, 試行)}) |
| 音の向きの推定 | fig_doa(真の向き, 推定) |
| 人との距離・立ち位置 | fig_proxemics(tracks) |
| 応答の速さ（条件の比べ） | fig_latency({条件: 値の列}) |
"""
from __future__ import annotations

import math

import numpy as np

import calc_robot as cr
import dataplots as dp
from dataplots import AUX, BAND, BASE, BASE_LS, EST, INK, LW_AUX, LW_DATA, LW_REF, MUTE, fit23, finish, fmt, legend_top, panel_label, ylabel_top
from indoor import _cbar, _heat_spec, cmap


def fig_joint_tracking(t, joints, *, unit="deg", caption="", no=None, xlabel="時間 [s]", width=7.2, row_h=1.45, synthetic=False):
    """関節ごとの指令（墨）と実際（橙）。joints={名前: (指令, 実際)}。枠の名前の横に RMSE と、速度の相互相関で出した遅れ。戻り値は (fig, {名前: 指標})。"""
    plt = dp._plt(); k = len(joints); fig, axs = plt.subplots(k, 1, figsize=(width, row_h * k + .8), sharex=True); axs = np.atleast_1d(axs); t = np.asarray(t, float); res = {}; ch = []; dt = float(np.median(np.diff(t)))
    for i, (ax, (name, (c, a))) in enumerate(zip(axs, joints.items())):
        c, a = np.asarray(c, float), np.asarray(a, float); m = cr.tracking(list(c), list(a)); m["delay"] = cr.delay_by_xcorr(list(c), list(a), dt); res[name] = m
        ax.plot(t, c, color=INK, lw=LW_DATA, label="指令"); ax.plot(t, a, color=EST, lw=LW_DATA, label="実際"); fit23(ax, np.r_[c, a]); ax._ytop = None; panel_label(ax, "ABCDEFG"[i] if k > 1 else "", f"{name} [{unit}]（RMSE {fmt(m['rmse'], 1)} {unit}・遅れ {fmt(1000 * m['delay'], 0)} ms）"); ax._ytop = f"関節角 [{unit}]"
        ax.yaxis.set_major_locator(plt.MaxNLocator(3))
        ch.append({"kind": "line", "height": 160, "title": name, "x": dp._axis(xlabel), "y": {"label": "関節角", "unit": unit, "dec": 1}, "series": [{"name": "指令", "role": "true", "data": dp._pts(t, c)}, {"name": "実際", "role": "est", "data": dp._pts(t, a)}]})
    legend_top(axs[0]); axs[-1].set_xlabel(xlabel); axs[-1].set_xlim(t[0], t[-1]); fig = finish(fig, caption, no, synthetic)
    dp._spec(fig, {"kind": "multi", "group": "joints", "title": caption, "charts": ch})
    return fig, res


def fig_step(t, y, target, *, ylabel="関節角 [deg]", caption="", no=None, size=(6.6, 3.2), synthetic=False):
    """ステップ応答。指令（墨）と応答（橙）、整定の帯（最後の値の ±2 %）。立ち上がり時間・整定時間・行き過ぎ量を枠に書く。戻り値は (fig, 指標)。"""
    plt = dp._plt(); fig, ax = plt.subplots(figsize=size); t, y = np.asarray(t, float), np.asarray(y, float); m = cr.step_metrics(list(t), list(y), target); A = abs(m["final"] - y[0]); u = dp._axis(ylabel)["unit"]
    ax.axhspan(m["final"] - .02 * A, m["final"] + .02 * A, color=BAND, lw=0, gid="band"); ax.plot([t[0], t[0], t[-1]], [y[0], target, target], color=INK, lw=LW_DATA, label="指令", drawstyle="default"); ax.plot(t, y, color=EST, lw=LW_DATA, label="応答")
    ax.axvline(t[0] + m["settle"], color=BASE, ls=BASE_LS, lw=LW_REF); ax.text(t[0] + m["settle"], y[0], " 整定", fontsize=9, color=MUTE, va="bottom"); fit23(ax, np.r_[y, target]); ax.set(xlabel="時間 [s]", xlim=(t[0] - .02 * (t[-1] - t[0]), t[-1])); ylabel_top(ax, ylabel); legend_top(ax)
    ax.text(.98, .1, f"立ち上がり時間（10→90 %）{fmt(m['rise'], 2)} s\n整定時間（±2 %）{fmt(m['settle'], 2)} s\n行き過ぎ量 {fmt(m['overshoot'], 1)} %・定常偏差 {fmt(m['offset'], 2, True)} {u}", transform=ax.transAxes, ha="right", va="bottom", fontsize=9, color=MUTE, bbox=dict(boxstyle="square,pad=.25", fc="white", ec="none"))
    dp._spec(fig, {"kind": "line", "title": caption, "x": {"label": "時間", "unit": "s"}, "y": dp._axis(ylabel), "series": [{"name": "指令", "role": "true", "data": [[float(t[0]), float(target)], [float(t[-1]), float(target)]]}, {"name": "応答", "role": "est", "data": dp._pts(t, y)}]})
    return finish(fig, caption, no, synthetic), m


def fig_workspace(d, *, steps=28, cell=14, caption="", no=None, size=(6.2, 4.4), pose=None, synthetic=False):
    """手先の届く範囲（旋回の軸を通る縦の断面 r–z）。色は、その位置に届く姿勢の中で最大の可操作度 w を、全体の最大で割った値（0〜1）。関節の可動範囲だけから計算し、干渉は見ない。
    pose に関節の角度を渡すと、その姿勢の腕を線で重ねる。戻り値は (fig, {r_max, z_min, z_max, w_max})。"""
    from matplotlib.collections import LineCollection
    P = np.array(cr.workspace_rz(d, steps)); plt = dp._plt(); fig, ax = plt.subplots(figsize=size); ax._nogrid = True
    i = (P[:, 0] // cell).astype(int); j0 = int(math.floor(P[:, 1].min() / cell)); j = (P[:, 1] // cell).astype(int) - j0; G = np.full((j.max() + 1, i.max() + 1), np.nan)
    for a, b, w in zip(i, j, P[:, 2]): G[b, a] = w if np.isnan(G[b, a]) else max(G[b, a], w)
    wm = float(np.nanmax(G)); G /= wm; R = (np.arange(G.shape[1]) + .5) * cell; Z = (np.arange(G.shape[0]) + j0 + .5) * cell
    im = ax.imshow(G, origin="lower", extent=(0, G.shape[1] * cell, j0 * cell, (j0 + G.shape[0]) * cell), cmap=cmap("score"), vmin=0, vmax=1, aspect="equal", interpolation="nearest")
    W = G.shape[1] * cell; ax.axhline(0, color=INK, lw=1.2); ax.set_xlim(0, W * 1.28); ax.annotate("机の面", (W * 1.27, 0), xytext=(0, -4), textcoords="offset points", ha="right", va="top", fontsize=9, color=INK)   # 名前は色の面の外（右の余白）に置く
    if pose is not None:
        f = cr.fk(d, pose); x0, y0 = d["joints"][0]["xyz"][:2]; q = [(0, 0)] + [(math.hypot(T[0][3] - x0, T[1][3] - y0), T[2][3]) for T in f["joints"]] + [(math.hypot(f["pos"][0] - x0, f["pos"][1] - y0), f["pos"][2])]; X, Y = zip(*q)
        ax.add_collection(LineCollection([np.c_[X, Y]], colors=INK, linewidths=3, zorder=5)); ax.plot(X[1:-1], Y[1:-1], "o", color=INK, ms=7, mfc="white", mec=INK, mew=1.6, ls="None", zorder=6); ax.plot(X[-1:], Y[-1:], "o", color=EST, ms=8, mfc=EST, mec="white", ls="None", zorder=6)
    ax.set(xlabel="水平距離 r [mm]"); ylabel_top(ax, "高さ z [mm]"); _cbar(fig, im, ax, "w / w_max [−]")
    dp._spec(fig, _heat_spec(caption, "水平距離 r [mm]", "高さ z [mm]", R, Z, G, "可操作度の比 w / w_max [−]", (0, 1), "score", aspect="equal"))
    return finish(fig, caption, no, synthetic), {"r_max": float(P[:, 0].max()), "z_min": float(P[:, 1].min()), "z_max": float(P[:, 1].max()), "w_max": wm}


def fig_pose_accuracy(points, command, *, caption="", no=None, size=(7.2, 3.6), synthetic=False):
    """同じ指令の位置に繰り返し向かった実測の点。A：上から（x–y）、B：横から（x–z）。十字＝指令、白い点＝1 回ずつ、橙の点＝重心、円＝半径 RP（重心から）。単位 mm、指令からのずれで描く。戻り値は (fig, {ap, rp, …})。"""
    from matplotlib.patches import Circle
    P = np.asarray(points, float) - np.asarray(command, float); m = cr.pose_accuracy([list(p) for p in P], [0, 0, 0]); g = m["centre"]; L = max(np.abs(P).max(), max(abs(v) for v in g) + m["rp"]) * 1.15; plt = dp._plt(); fig, axs = plt.subplots(1, 2, figsize=size)
    for ax, (i, j), nm, yl in zip(axs, ((0, 1), (0, 2)), ("上から", "横から"), ("y のずれ [mm]", "z のずれ [mm]")):
        ax.axhline(0, color=BASE, lw=1); ax.axvline(0, color=BASE, lw=1); ax.add_patch(Circle((g[i], g[j]), m["rp"], fc="none", ec=EST, lw=1.6, ls=(0, (4, 2)))); ax.plot(P[:, i], P[:, j], "o", color=INK, ms=5, mfc="white", mec=INK, mew=1.1, ls="None", label="1 回ずつ"); ax.plot([g[i]], [g[j]], "o", color=EST, ms=8, mfc=EST, mec="white", ls="None", label="重心"); ax.plot([0], [0], "+", color=INK, ms=14, mec=INK, mew=2, ls="None", label="指令")
        ax.set(xlim=(-L, L), ylim=(-L, L), aspect="equal", xlabel="x のずれ [mm]"); ylabel_top(ax, yl); panel_label(ax, "AB"[j - 1], nm)
    h, l = axs[0].get_legend_handles_labels(); axs[1].legend(h, l, loc="lower right", bbox_to_anchor=(1, 1.02), ncol=3, fontsize=9, borderaxespad=0, columnspacing=.8, handletextpad=.2)
    dp._stat(axs[0], f"AP {fmt(m['ap'], 2)} mm・RP {fmt(m['rp'], 2)} mm\nn = {m['n']}", "tl")
    dp._spec(fig, {"kind": "scatter", "identity": False, "title": caption, "x": {"label": "x のずれ", "unit": "mm", "dec": 2}, "y": {"label": "y のずれ", "unit": "mm", "dec": 2}, "series": [{"name": "1 回ずつ", "role": "true", "data": [[float(p[0]), float(p[1]), f"{k + 1} 回目"] for k, p in enumerate(P)]}, {"name": "重心", "role": "est", "data": [[float(g[0]), float(g[1]), "重心"]]}]})
    return finish(fig, caption, no, synthetic), m


def fig_error_map(targets, errors, *, groups=None, caption="", no=None, size=(7.2, 3.6), vref=None, max_arrows=220, synthetic=False):
    """作業の範囲での位置の誤差。A：上から見た指令の位置と、誤差の向き・大きさ（矢印。長さは見本の矢印と比べる）、B：誤差の大きさの分布（中央値と 95 パーセンタイル）。targets・errors は n×3（mm。誤差＝実測 − 指令）。
    違う位置の点を並べた図なので、繰返し精度（RP）ではない。groups は点ごとの名前（B で分ける）。"""
    T, E = np.asarray(targets, float), np.asarray(errors, float); e = np.linalg.norm(E, axis=1); plt = dp._plt(); fig, (a, b) = plt.subplots(1, 2, figsize=size, gridspec_kw={"width_ratios": [1.15, 1]}); zq = np.abs(T[:, 2] - np.median(T[:, 2])); S = np.flatnonzero(zq <= zq.min() + .08 * (np.ptp(T[:, 2]) or 1)); S = S[::max(1, len(S) // max_arrows)]
    span = max(np.ptp(T[:, 0]), np.ptp(T[:, 1])); vref = vref or float(f"{np.median(e):.1g}"); sc = vref / (span * .07)
    q = a.quiver(T[S, 0], T[S, 1], E[S, 0], E[S, 1], angles="xy", scale_units="xy", scale=sc, color=AUX, width=.005, headwidth=3.6); a.quiverkey(q, .86, 1.06, vref, f"{fmt(vref, 0 if vref >= 1 else 2)} mm", labelpos="W", coordinates="axes", color=AUX, labelcolor=INK, fontproperties={"size": 9}); a.set(aspect="equal", xlabel="x [mm]"); ylabel_top(a, "y [mm]"); panel_label(a, "A", "誤差の向き（高さの中央の点）"); a.margins(.08); a.xaxis.set_major_locator(plt.MaxNLocator(4)); a.yaxis.set_major_locator(plt.MaxNLocator(5))
    hi = np.percentile(e, 99.5); bins = np.linspace(0, hi, 31); b.hist(e, bins=bins, color=AUX, alpha=.8, rwidth=.9); med, p95 = np.percentile(e, [50, 95])
    b.axvline(med, color=INK, ls="-", lw=LW_REF); b.axvline(p95, color=INK, ls=BASE_LS, lw=LW_REF); b.set_ylim(0, b.get_ylim()[1] * 1.3); dp._stat(b, f"実線 中央値 {fmt(med, 1)} mm\n点線 95 パーセンタイル {fmt(p95, 1)} mm", "tl")
    b.set(xlabel="位置の誤差の大きさ [mm]", xlim=(0, hi)); ylabel_top(b, "指令の位置の数 [個]"); panel_label(b, "B", f"n = {len(e):,}")
    dp._spec(fig, {"kind": "hist", "title": caption, "x": {"label": "位置の誤差の大きさ", "unit": "mm", "dec": 1}, "y": {"label": "個数"}, "bins": 30, "series": [{"name": "誤差の大きさ", "role": "aux", "values": [round(float(v), 3) for v in e]}]})
    return finish(fig, caption, no, synthetic), {"median": float(med), "p95": float(p95), "mean": float(e.mean()), "n": len(e)}


def fig_success(rows, *, caption="", no=None, xlabel="成功率 [%]（試行の数に対する成功の数）", width=6.8, synthetic=False, main=None):
    """課題の成功率。点＝割合、横の線＝Wilson の 95 % 信頼区間。rows={条件: (成功の数, 試行の数)}。右に「成功 / 試行」を書く。main の条件を橙にする。"""
    plt = dp._plt(); N = list(rows)[::-1]; fig, ax = plt.subplots(figsize=(width, .46 * len(N) + 1)); ax._hbar = True; items = []
    for y, n in enumerate(N):
        k, m = rows[n]; lo, hi = cr.wilson(k, m); p = k / m; c = EST if n == main else INK; ax.plot([100 * lo, 100 * hi], [y, y], color=c, lw=2, solid_capstyle="round"); ax.plot([100 * p], [y], "o", color=c, ms=8, mfc=c, mec="white", mew=1.2); ax.text(102, y, f"{k} / {m}", va="center", fontsize=9, color=INK); items.append({"name": n, "value": 100 * p, "role": "est" if n == main else "aux", "err": None})
    for v in range(0, 101, 25): ax.axvline(v, color=dp.GRID, lw=.8, zorder=0)
    ax.set_yticks(range(len(N)), N); ax.set(xlim=(0, 100), ylim=(-.6, len(N) - .4), xlabel=xlabel, xticks=range(0, 101, 25)); ax.tick_params(axis="y", length=0); ax.spines["left"].set_visible(False)
    dp._spec(fig, {"kind": "barh", "title": caption, "x": {"label": "成功率", "unit": "%", "dec": 0}, "items": [{k: v for k, v in i.items() if v is not None} for i in items[::-1]], "note": "95 % 信頼区間は静止画の図にある"})
    return finish(fig, caption, no, synthetic), {n: cr.wilson(*rows[n]) for n in rows}


def fig_doa(true_deg, est_deg, *, gate=15, caption="", no=None, size=(7.2, 3.2), synthetic=False):
    """音源の到来方向の推定。A：真の向きごとの誤差（推定 − 真値、−180〜180 に折り返す）、B：誤差の大きさの累積の割合。帯は許す範囲 ±gate [deg]。戻り値は (fig, {mae, within, flips, n})。flips は前後の取り違え（誤差が 90 deg を超える）の数。"""
    T = np.asarray(true_deg, float); e = np.array([cr.angle_error(a, b) for a, b in zip(est_deg, T)]); a = np.sort(np.abs(e)); n = len(e); plt = dp._plt(); fig, (p, q) = plt.subplots(1, 2, figsize=size, gridspec_kw={"width_ratios": [1.5, 1]}); m = {"mae": float(a.mean()), "median": float(np.median(a)), "within": float(np.mean(a <= gate)), "flips": int((a > 90).sum()), "n": n}
    p.axhspan(-gate, gate, color=BAND, lw=0, gid="band"); p.axhline(0, color=BASE, ls=BASE_LS, lw=LW_REF); p.plot(T, e, "o", color=EST, ms=4.5, mfc=EST, mec="white", mew=.5, ls="None"); L = max(gate * 2, a[-1] * 1.15); p.set(xlabel="真の向き [deg]（0 が正面）", ylim=(-L, L), xticks=range(-180, 181, 60), xlim=(-185, 185)); ylabel_top(p, "向きの誤差 [deg]"); panel_label(p, "A")
    q.plot(np.r_[0, a], 100 * np.arange(n + 1) / n, color=INK, lw=LW_DATA, drawstyle="steps-post"); q.axvline(gate, color=BASE, ls=BASE_LS, lw=LW_REF); q.set(xlabel="誤差の大きさ [deg]", ylim=(0, 125), yticks=range(0, 101, 25), xlim=(0, max(gate * 2, float(np.percentile(a, 99)) * 1.1))); ylabel_top(q, "累積の割合 [%]"); panel_label(q, "B"); q.text(gate, 103, f" {gate} deg 以内 {fmt(100 * m['within'], 0)} %", fontsize=9, color=INK, va="bottom", ha="left" if gate < q.get_xlim()[1] * .5 else "right")
    dp._spec(fig, {"kind": "scatter", "identity": False, "title": caption, "x": {"label": "真の向き", "unit": "deg", "dec": 0}, "y": {"label": "誤差", "unit": "deg", "dec": 1}, "series": [{"name": "1 回ずつ", "role": "est", "data": [[float(x), float(y), ""] for x, y in zip(T, e)]}]})
    return finish(fig, caption, no, synthetic), m


def fig_proxemics(tracks, *, caption="", no=None, size=(5.4, 5.4), rmax=2.6, fov=None, desk=None, synthetic=False):
    """ロボットを真ん中に、上から見た人の立ち位置。tracks={名前: [[x, y]…]}（m。x は正面、y は左）。同心円は Hall の対人距離の境（0.45・1.2・3.6 m）。fov=度 でカメラの視野、desk=(奥行, 幅) で机。"""
    from matplotlib.collections import LineCollection
    from matplotlib.patches import Circle, Rectangle, Wedge
    plt = dp._plt(); fig, ax = plt.subplots(figsize=size); ax._nogrid = True; X = lambda p: -p[:, 1]; Y = lambda p: p[:, 0]
    for r, lab in ((.45, "0.45"), (1.2, "1.2"), (3.6, "3.6")):
        if r <= rmax * 1.3: ax.add_patch(Circle((0, 0), r, fc="none", ec=BASE, lw=1, ls=(0, (4, 3)), zorder=2)); ax.text(0, -r, f"{lab} m", fontsize=9, color=MUTE, ha="center", va="center", bbox=dict(boxstyle="square,pad=.12", fc="white", ec="none")) if r < rmax else None
    for r, t in ((.33, "密接"), (.87, "個体"), (1.75, "社会")): ax.text(r * .71, -r * .71, t, fontsize=9, color=MUTE, ha="center", va="center")
    if fov: ax.add_patch(Wedge((0, 0), rmax * 1.5, 90 - fov / 2, 90 + fov / 2, fc=AUX, alpha=.08, ec="none")); ax.text(0, rmax * .95, f"カメラの視野 {fov} deg", ha="center", fontsize=9, color=MUTE, va="top")
    if desk: ax.add_patch(Rectangle((-desk[1] / 2, -desk[0] / 2), desk[1], desk[0], fc="#eef0f3", ec=BASE, lw=1, zorder=1, gid="band"))
    st = [(INK, "-", "o"), (EST, "-", "s"), (AUX, (0, (3, 2)), "D"), (MUTE, (0, (1.2, 1.6)), "^")]; res = {}
    for (n, p), (c, ls, mk) in zip(tracks.items(), st):
        p = np.atleast_2d(np.asarray(p, float)); d = np.hypot(p[:, 0], p[:, 1]); res[n] = {"min": float(d.min()), "last": float(d[-1]), "zone": cr.distance_zone(float(d.min()))}
        if len(p) > 1: ax.add_collection(LineCollection([np.c_[X(p), Y(p)]], colors=c, linestyles=ls, linewidths=2.4, zorder=3))
        ax.plot(X(p)[-1:], Y(p)[-1:], mk, color=c, ms=10, mfc=c, mec="white", mew=1.4, ls="None", label=f"{n}（最も近い距離 {fmt(d.min(), 2)} m）", zorder=5)
    ax.plot([0], [0], "o", color=INK, ms=13, mfc="white", mec=INK, mew=2, zorder=6); ax.plot([0, 0], [0, .16], color=INK, lw=2, zorder=6, gid="aux"); ax.set(xlim=(-rmax, rmax), ylim=(-rmax, rmax), aspect="equal", xlabel="左右の位置 [m]（右が＋）"); ylabel_top(ax, "正面の位置 [m]"); ax.legend(loc="lower right", bbox_to_anchor=(1, 1.02), fontsize=9, ncol=1)
    dp._spec(fig, {"kind": "scatter", "identity": False, "title": caption, "x": {"label": "左右の位置", "unit": "m", "dec": 2}, "y": {"label": "正面の位置", "unit": "m", "dec": 2}, "series": [{"name": n, "role": r, "data": [[float(-q[1]), float(q[0]), n] for q in np.atleast_2d(np.asarray(p, float))]} for (n, p), r in zip(tracks.items(), ("true", "est", "aux", "ref"))]})
    return finish(fig, caption, no, synthetic), res


def fig_latency(rows, *, xlabel="応答潜時 [ms]（人の発話の終わりからロボットの発話の始まりまで）", ref=None, caption="", no=None, width=7.2, synthetic=False, seed=0, main=None):
    """条件ごとの 1 回ずつの値（淡い点）と、中央値（縦の線）・四分位範囲（太い横の線）。rows={条件: 値の列}。ref=(値, 名前) で基準の線。"""
    plt = dp._plt(); N = list(rows)[::-1]; rng = np.random.default_rng(seed); fig, ax = plt.subplots(figsize=(width, .72 * len(N) + 1)); ax._hbar = True; res = {}
    for y, n in enumerate(N):
        v = np.asarray(rows[n], float); q1, m, q3 = np.percentile(v, [25, 50, 75]); c = EST if n == main else INK; res[n] = {"median": float(m), "q1": float(q1), "q3": float(q3), "n": len(v)}
        ax.plot(v, y + rng.uniform(-.24, .24, len(v)), "o", color=c, ms=4, mfc=c, mec="none", alpha=.28, ls="None"); ax.plot([q1, q3], [y, y], color=c, lw=5, solid_capstyle="butt", alpha=.9); ax.plot([m, m], [y - .3, y + .3], color=c, lw=2.6); ax.text(m, y + .33, f"{fmt(m, 0)}", ha="center", va="bottom", fontsize=9, color=INK, bbox=dict(boxstyle="square,pad=.08", fc="white", ec="none", alpha=.85))
    if ref: ax.axvline(ref[0], color=BASE, ls=BASE_LS, lw=LW_REF); ax.text(ref[0], len(N) - .42, " " + ref[1], fontsize=9, color=MUTE, va="bottom")
    ax.set_yticks(range(len(N)), [f"{n}（n = {len(rows[n])}）" for n in N]); ax.set(xlabel=xlabel, ylim=(-.6, len(N) - .3), xlim=(0, None)); ax.tick_params(axis="y", length=0); ax.spines["left"].set_visible(False)
    dp._spec(fig, {"kind": "barh", "title": caption, "x": {"label": "中央値", "unit": dp._axis(xlabel)["unit"] or "ms", "dec": 0}, "items": [{"name": n, "value": res[n]["median"], "role": "est" if n == main else "aux"} for n in rows]})
    return finish(fig, caption, no, synthetic), res
