"""室内・空調・卓上ロボットの図の見本を全部作る（公開データ。無い所は「合成」と書く）。
  python3 tools/examples/indoor/make_figs.py --out out/indoor --font NotoSansJP-Regular.ttf --font NotoSansJP-Bold.ttf
matplotlib と numpy を使うので、CI では回さない（手元で確かめる）。FIGURE_RULES の注意が 1 件でもあれば終わりに止まる。データの出どころは README.md。"""
import argparse
import csv
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent; KIT = HERE.parents[2] / "visual-orchestrator/kit"; SC = KIT / "scene3d/examples"
sys.path.insert(0, str(KIT / "dataplots"))
import numpy as np  # noqa: E402

import calc_robot as cr  # noqa: E402
import camera as dc  # noqa: E402
import dataplots as dp  # noqa: E402
import indoor as di  # noqa: E402
import robot as dr  # noqa: E402

ap = argparse.ArgumentParser(); ap.add_argument("--out", default="out/indoor"); ap.add_argument("--font", action="append"); ap.add_argument("--only", default="")
A = ap.parse_args(); OUT = Path(A.out); dp.setup(A.font); warn = []; facts = {}
rd = lambda f: list(csv.DictReader(open(HERE / f, encoding="utf-8"))); col = lambda R, k: np.array([float(r[k]) for r in R])
_check = dp.check


def ground(fig):
    """字の下地を調べる。字だけを透明にして描き、字の枠の中で、字の色とのコントラスト比が 3 未満の画素が 2 割を超えたら知らせる（濃い面・線・記号に重なった字）。字どうしの重なりも知らせる。"""
    from matplotlib.colors import to_rgb
    from matplotlib.text import Text
    T = [(t, t.get_color(), t.get_window_extent()) for t in fig.findobj(Text) if t.get_visible() and t.get_text().strip()]; off = {id(l) for a in fig.axes for x in (a.xaxis, a.yaxis) for k in x.get_major_ticks() + x.get_minor_ticks() if not min(x.get_view_interval()) - 1e-9 <= k.get_loc() <= max(x.get_view_interval()) + 1e-9 for l in (k.label1, k.label2)}   # 範囲の外の目盛りの字は描かれない
    T = [x for x in T if id(x[0]) not in off]; T = [x for x in T if x[2].width > 1]; out = []
    for t, c, b in T: t.set_color((0, 0, 0, 0))
    fig.canvas.draw(); im = np.asarray(fig.canvas.buffer_rgba())[::-1, :, :3] / 255
    lum = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4) @ [.2126, .7152, .0722]
    for t, c, b in T:
        t.set_color(c); g = im[max(0, int(b.y0)):int(b.y1) + 1, max(0, int(b.x0)):int(b.x1) + 1].reshape(-1, 3)
        if len(g): a, k = lum(g), float(lum(np.array(to_rgb(c)))); r = (np.maximum(a, k) + .05) / (np.minimum(a, k) + .05); out += [f"字「{t.get_text()[:12]}」の下地の {100 * np.mean(r < 3):.0f} % が読みにくい"] if np.mean(r < 3) > .2 else []
    for i, (t, _, a) in enumerate(T):
        for u, _, b in T[:i]:
            if min(a.x1, b.x1) - max(a.x0, b.x0) > 2 and min(a.y1, b.y1) - max(a.y0, b.y0) > .35 * min(a.height, b.height): out.append(f"字「{t.get_text()[:12]}」と「{u.get_text()[:12]}」が重なっている")
    return out


def check(fig, name=""):
    w = _check(fig, name) + ground(fig); warn.extend(f"{name}：{x}" for x in w); return w


dp.check = check


def want(n): return not A.only or n in A.only.split(",")
def save(r, name): fig, info = r if isinstance(r, tuple) else (r, None); facts[name] = info; dp.save(fig, OUT / name)


def grid(R, u, v, k, us, vs):   # 格子の点ごとに最も近い計算の点の値（補間しない）
    U, V, K = col(R, u), col(R, v), col(R, k); g = np.empty((len(vs), len(us)))
    for j, b in enumerate(vs):
        for i, a in enumerate(us):
            d = (U - a) ** 2 + (V - b) ** 2; n = int(d.argmin()); g[j, i] = K[n] if d[n] < .2 ** 2 else np.nan
    return g


if want("plan"): save(di.fig_plan(SC / "office_floor.json", caption="架空の執務室の平面と空調・センサーの位置"), "plan")
if want("plan_meeting"): save(di.fig_plan(SC / "meeting_room.json", caption="架空の会議室の平面と人・空調の位置", size=(6.4, 5)), "plan_meeting")
if want("plan_classroom"): save(di.fig_plan(SC / "classroom.json", cover=False, caption="架空の教室の平面とカメラの位置", size=(6.4, 7)), "plan_classroom")
if want("plan_facing"): save(di.fig_plan(SC / "facing_desk.json", caption="架空の対面の机とカメラの画角", size=(6, 4.6)), "plan_facing")
if want("cam_cover"): save(dc.fig_camera_cover(SC / "ceiling_cameras.json", ["fish", "dome"], plane=1100, caption="天井カメラ 2 台の写る範囲と死角（架空の機種の画角での計算）"), "cam_cover")
if want("cam_cover_class"): save(dc.fig_camera_cover(SC / "classroom.json", ["front"], plane=1150, caption="教室の前方のカメラの写る範囲と死角（架空の機種の画角での計算）", size=(6.4, 7)), "cam_cover_class")
if want("cam_density"): save(dc.fig_camera_density(SC / "classroom.json", ["front"], plane=1150, caption="教室の前方のカメラの画素密度の段（架空の機種の画角での計算）", size=(6.4, 6.6)), "cam_density")
if want("cam_side"): save(dc.fig_camera_side(SC / "classroom.json", "front", caption="教室の前方のカメラの高さ・見下ろし角と写る距離（架空の機種の画角での計算）"), "cam_side")
if want("cam_seats"): save(dc.fig_camera_seats(SC / "classroom.json", "front", caption="席ごとの顔の幅の画素数（架空の機種の画角での計算）"), "cam_seats")
if want("plan_field"):
    R = rd("cfd_room_z1.1m.csv"); us, vs = (np.arange(44) + .5) * 8.8 / 44, (np.arange(31) + .5) * 6.1 / 31; T = grid(R, "x_m", "y_m", "temp_c", us, vs); w = []
    for a in np.arange(.5, 8.8, .6):
        for b in np.arange(.5, 6.1, .6):
            r = min(R, key=lambda r: (float(r["x_m"]) - a) ** 2 + (float(r["y_m"]) - b) ** 2)
            if math.dist((float(r["x_m"]), float(r["y_m"])), (a, b)) < .15: w.append([float(r["x_m"]) - 4.4, 3.05 - float(r["y_m"]), float(r["u_m_s"]), -float(r["v_m_s"])])
    room = {"props": [{"id": "r", "kind": "office_room", "size": [8800, 6100], "walls": ["back", "left", "right", "front"]}]}
    save(di.fig_plan(room, field={"x": us - 4.4, "z": (3.05 - vs)[::-1], "values": T[::-1], "label": "気温 [°C]", "scale": "temp", "vectors": w, "vref": .2, "vlen": .6}, caption="床から 1.1 m の気温と水平の気流の分布（数値流体計算）"), "plan_field")
if want("section"):
    R = rd("cfd_room_x3.83m.csv"); us, hs = np.arange(.1, 6.1, .1), np.arange(.1, 3.2, .1); w = []
    for a in np.arange(.3, 6.1, .45):
        for b in np.arange(.25, 3.2, .4):
            r = min(R, key=lambda r: (float(r["y_m"]) - a) ** 2 + (float(r["z_m"]) - b) ** 2)
            if math.dist((float(r["y_m"]), float(r["z_m"])), (a, b)) < .12: w.append([float(r["y_m"]), float(r["z_m"]), float(r["v_m_s"]), float(r["w_m_s"])])
    save(di.fig_section(us, hs, grid(R, "y_m", "z_m", "temp_c", us, hs), label="気温 [°C]", vectors=w, vref=.2, vlen=.5, lines=[(1.1, "座った人の頭の高さ 1.1 m")], caption="吹出口を通る縦の断面の気温と気流の分布（数値流体計算）"), "section")
if want("profile"):
    R = rd("office_vertical_temp.csv"); pick = lambda c: np.array([[float(r[k]) for k in ("ta_0_1m_c", "ta_0_6m_c", "ta_1_1m_c")] for r in R if r["cooling_type"] == c]); G = {n: ([.1, .6, 1.1], pick(c)) for n, c in (("冷房あり", "air conditioned"), ("自然換気", "naturally ventilated"))}
    save(di.fig_profile({k: v for k, v in G.items() if len(v[1]) > 30}, caption="執務室の高さ 3 点の気温の分布（実測）", limit=3), "profile")
if want("air_course"):
    R = [r for r in rd("office_roomD_5min.csv") if r["time"].startswith("2023-03-09")]; t = np.arange(len(R)) / 12; q = col(R, "ahu_supply_m3h"); on = np.flatnonzero(q > 100)
    save(di.fig_stack(t, [{"label": "在室の人数 [人]", "kind": "fill", "series": {"在室": (col(R, "people"), "main")}, "int": True, "h": .7}, {"label": "給気の風量（建物の空調機）[10³ m³/h]", "kind": "fill", "series": {"風量": (q / 1000, "aux")}, "h": .7},
                          {"label": "CO2 濃度 [ppm]", "series": {"CO2": (col(R, "co2_ppm"), "main")}, "limit": (1000, "1000 ppm"), "h": 1.3}, {"label": "室温 [°C]", "series": {"室温": (col(R, "temp_c"), "main")}}],
                      bands=[(t[on[0]], t[on[-1]], "空調機が動いている時間")], xticks=range(0, 25, 3), caption="執務室の在室・給気・CO2 濃度・室温の 1 日の移り変わり（実測）"), "air_course")
    facts["air_course"] = {"co2_max": float(col(R, "co2_ppm").max()), "ahu_on": [float(t[on[0]]), float(t[on[-1]])]}
if want("carpet"):
    R = rd("office_roomD_5min.csv"); D = sorted({r["time"][:10] for r in R}); V = np.array([col([r for r in R if r["time"][:10] == d], "co2_ppm")[:288].reshape(-1, 6).mean(1) for d in D])
    save(di.fig_carpet([f"{int(d[5:7])}/{int(d[8:])}（{'月火水木金土日'[__import__('datetime').date.fromisoformat(d).weekday()]}）" for d in D], V, caption="執務室の CO2 濃度の日ごと・時刻ごとの一覧（実測、30 分の平均）", tick_every=1, size=(7.2, 4.2)), "carpet")
if want("decay"):
    rng = np.random.default_rng(1); t = np.arange(0, 1.51, 1 / 12); save(di.fig_decay(t, 420 + 900 * np.exp(-1.8 * t) + rng.normal(0, 12, len(t)), 420, caption="人が出た後の CO2 濃度の減衰から求めた換気回数", synthetic=True), "decay")
if want("pmv"):
    base = dict(rh=50, met=1.2); save(di.fig_pmv([dict(name="夏 26 °C・軽装", ta=26, tr=26, v=.1, clo=.5, **base), dict(name="夏 26 °C・気流 0.4 m/s", ta=26, tr=26, v=.4, clo=.5, **base), dict(name="冬 20 °C・上着", ta=20, tr=19, v=.1, clo=1.0, **base), dict(name="夏 28 °C・軽装", ta=28, tr=28, v=.1, clo=.5, **base)], caption="4 つの条件での快適性の予測（PMV と PPD）"), "pmv")
if want("tsv_pmv"): save(di.fig_tsv_pmv([dict(pmv=float(r["pmv_bin_centre"]), n=int(r["n"]), mean=float(r["tsv_mean"]), sd=float(r["tsv_sd"])) for r in rd("tsv_by_pmv_bin.csv")], caption="執務室の人の申告と PMV の予測のずれ（実測）"), "tsv_pmv")
if want("psychro"): save(di.fig_psychro({"外気": (33, 62), "室内": (26, 50), "混合": (28.1, 55), "吹出": (14, 92)}, [("外気", "混合"), ("室内", "混合"), ("混合", "吹出"), ("吹出", "室内")], zone=(18, 28, 40, 70, "18〜28 °C・40〜70 %"), caption="夏の冷房での空気の状態の変化（見本の値）", synthetic=True), "psychro")
if want("categories"): save(di.fig_categories({"制御なし": [22, 31, 20, 27], "室温だけで制御": [35, 38, 15, 12], "在室と PMV で制御": [52, 34, 9, 5]}, caption="制御の方法ごとの、快適性の区分の時間の割合", synthetic=True), "categories")

if want("tracking"):
    R = rd("so100_episode0.csv"); J = {"肩の上下": "shoulder_lift", "ひじ": "elbow_flex", "手首の曲げ": "wrist_flex"}; save(dr.fig_joint_tracking(col(R, "time_s"), {n: (col(R, f"cmd_{k}_deg"), col(R, f"act_{k}_deg")) for n, k in J.items()}, caption="卓上アーム SO-100 の 1 回の動作での関節角の追従（実測）"), "tracking")
if want("step"):
    t = np.arange(0, 1.5, .005); z, w = .45, 14; wd = w * math.sqrt(1 - z * z); save(dr.fig_step(t, 30 * (1 - np.exp(-z * w * t) * (np.cos(wd * t) + z / math.sqrt(1 - z * z) * np.sin(wd * t))), 30, caption="関節 1 つのステップ応答と整定時間の読み方", synthetic=True), "step")
if want("workspace"): d = cr.load("desk_arm"); save(dr.fig_workspace(d, pose=d["poses"]["work"], caption="卓上アームの手先の届く範囲と可操作度の分布（架空の腕の計算）"), "workspace")
if want("pose_accuracy"): rng = np.random.default_rng(3); save(dr.fig_pose_accuracy(rng.normal([.35, -.2, .15], [.12, .09, .07], (30, 3)), [0, 0, 0], caption="同じ指令に 30 回向かったときの位置の正確さと繰返し精度", synthetic=True), "pose_accuracy")
if want("error_map"): R = [r for r in rd("ur5_position_error.csv") if r["pose_set"] == "grid"]; save(dr.fig_error_map(np.c_[col(R, "x_t_mm"), col(R, "y_t_mm"), col(R, "z_t_mm")], np.c_[col(R, "dx_mm"), col(R, "dy_mm"), col(R, "dz_mm")], caption="産業用アーム UR5 の作業範囲での位置の誤差の偏り（実測）"), "error_map")
if want("success"): save(dr.fig_success({"つかむ": (19, 20), "積む": (14, 20), "ねじを回す": (8, 20), "布をたたむ": (3, 20)}, main="ねじを回す", caption="卓上アームの課題ごとの成功率と 95 % 信頼区間", synthetic=True), "success")
if want("doa"):
    rng = np.random.default_rng(5); T = np.repeat(np.arange(-180, 180, 15), 8).astype(float); e = rng.normal(0, 5, len(T)); k = rng.choice(len(T), 5, replace=False); e[k] = np.where(np.abs(T[k]) > 90, 180 - 2 * np.abs(T[k]), 180 - 2 * np.abs(T[k])) * .5; save(dr.fig_doa(T, T + e, caption="対話ロボットの音源の向きの推定の誤差", synthetic=True), "doa")
if want("proxemics"):
    s = np.linspace(0, 1, 30); save(dr.fig_proxemics({"話しかけた人": np.c_[2.4 - 1.7 * s, .9 - .8 * s ** 2], "通り過ぎた人": np.c_[1.9 - .1 * s, 2.3 - 4.2 * s]}, fov=70, desk=(.7, 1.4), caption="机の上のロボットから見た人の動きと対人距離", synthetic=True), "proxemics")
if want("latency"): rng = np.random.default_rng(7); save(dr.fig_latency({"端末で処理": rng.lognormal(6.25, .25, 40), "通信を使う": rng.lognormal(7.0, .35, 40), "通信と先読み": rng.lognormal(6.55, .3, 40)}, main="通信と先読み", caption="処理の方法ごとの応答潜時", synthetic=True), "latency")

(OUT / "facts.json").write_text(json.dumps(facts, ensure_ascii=False, indent=1, default=float), encoding="utf-8")
print("\n".join(warn) or "", end="\n" if warn else "")
print(f"図 {len(facts)} 枚、注意 {len(warn)} 件 → {OUT}"); sys.exit(bool(warn))
