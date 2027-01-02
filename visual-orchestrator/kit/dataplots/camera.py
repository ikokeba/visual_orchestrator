"""カメラの配置の図（dataplots の仲間）。計算は calc_camera.py、部屋と物の位置は scene3d の場面の JSON。

  import dataplots as dp, camera as dc
  fig, info = dc.fig_camera_cover("classroom.json", ["front"], plane=1150, caption="教室の前方のカメラで写る範囲")

| 見せたい関係 | 関数 |
|---|---|
| どこが写り、どこが隠れるか（平面） | fig_camera_cover(scene, cams) |
| どこまで細かく写るか（画素密度の段） | fig_camera_density(scene, cams) |
| 高さと傾きで、どこから写り始めるか（縦の断面） | fig_camera_side(scene, cam) |
| 席ごとの顔の画素数 | fig_camera_seats(scene, cam) |

どの図も「画角と外形の箱からの計算」で、実機の写り（ゆがみ・ぼけ・暗さ）ではない。画角と画素数は機種の仕様の値を入れ、場面の JSON の "camera_basis" に根拠を書く（例「計算（架空の機種の画角）」）。図の右下に出る。
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np

import calc_camera as cc
import calc_layout as cl
import dataplots as dp
import indoor as di
from dataplots import AUX, BASE, BASE_LS, EST, FIT, INK, LW_REF, MUTE, finish, fmt, ylabel_top


def _scene(s): return s if isinstance(s, dict) else json.loads(Path(s).read_text(encoding="utf-8"))


def fig_camera_cover(scene, cams=None, *, plane=1100, step=100, area=None, caption="", no=None, size=None, synthetic=False, labels=True):
    """写る範囲と死角の平面図。緑＝写る（濃い緑＝2 台以上）、濃い灰＝画角には入るが物に隠れる、色なし＝画角の外。凡例の割合は、物の中を除く床面積に対する割合。戻り値は (fig, 割合)。"""
    sc = _scene(scene); r = cc.cover(sc, cams, plane=plane, step=step, area=area); return di.fig_plan(sc, cover=r, caption=caption, no=no, size=size, synthetic=synthetic, labels=labels), r["frac"]


def fig_camera_density(scene, cams=None, *, plane=1100, step=100, levels=None, caption="", no=None, size=None, synthetic=False):
    """画素密度 [px/m] の段の平面図。段の境は IEC 62676-4:2025 の値（calc_camera.LEVELS）。複数のカメラは、いちばん高い値を取る。写らない所は色なし。"""
    from matplotlib.colors import BoundaryNorm, ListedColormap
    sc = _scene(scene); r = cc.cover(sc, cams, plane=plane, step=step); V = np.array([[np.nan if v is None else v for v in row] for row in r["px"]], float); E = cl.resolve_plan(sc); x0, x1, z0, z1 = (v / 1000 for v in cl.room(E)); m = .25
    A = [0] + (levels or [v for v, *_ in cc.LEVELS]); B = [b for b in A if b < np.nanmax(V)]; B = [max(b for b in B if b <= np.nanmin(V))] + [b for b in B if b > np.nanmin(V)]; B = B + [next((v for v, *_ in cc.LEVELS if v > max(np.nanmax(V), B[-1])), B[-1] * 2)]; k = len(B) - 1; cm = ListedColormap([di.cmap("score")(.1 + .8 * i / max(1, k - 1)) for i in range(k)]); cm.set_bad((1, 1, 1, 0)); plt = dp._plt()
    fig, ax = plt.subplots(figsize=size or (7.2, 7.2 * (z1 - z0 + 2 * m) / (x1 - x0 + 2 * m) * .88 + .7)); ax._nogrid = True
    im = ax.imshow(V, extent=(r["x0"] / 1000, (r["x0"] + V.shape[1] * r["sx"]) / 1000, (r["z0"] + V.shape[0] * r["sz"]) / 1000, r["z0"] / 1000), cmap=cm, norm=BoundaryNorm(B, k), interpolation="nearest", zorder=.5)
    lim = (x0 - m, x1 + m, z0 - m, z1 + m)
    for e in E: (di._room if e["sym"] == "room" else di._symbol)(ax, e, True)
    for c in cc.cameras(sc, E).values():
        if c["id"] in r["cams"]: di._camera(ax, c, sc, lim, plane)
    ax.set(xlim=lim[:2], ylim=(lim[3], lim[2]), aspect="equal", xlabel="x [m]"); ylabel_top(ax, "z [m]"); di.cam_basis(ax, sc, plane); cb = di._cbar(fig, im, ax, "画素密度 [px/m]"); cb.set_ticks(B); cb.set_ticklabels([fmt(b, 0) for b in B])
    return finish(fig, caption, no, synthetic), {"max": float(np.nanmax(V)), "min": float(np.nanmin(V)), **{f"ge{v}": float(np.nanmean(V >= v)) for v, *_ in cc.LEVELS}}


def fig_camera_side(scene, cam=None, *, heights=((1150, "座った人の目 1.15 m"),), rmax=None, caption="", no=None, size=(7.2, 3.4), synthetic=False):
    """光軸を通る縦の断面。カメラの高さ・見下ろし角・縦の画角と、各高さの面で写り始める・終わる水平距離。物は描かない（隠れる所は fig_camera_cover）。普通のレンズだけ。戻り値は (fig, {高さ: (近い端, 遠い端) [m]})。"""
    from matplotlib.patches import Polygon
    sc = _scene(scene); C = cc.cameras(sc); c = C[cam] if cam else next(iter(C.values())); H, t, v = c["pos"][1] / 1000, c["tilt"], c["fov"][1]
    if c["proj"] != "rect": raise ValueError("fig_camera_side は普通のレンズ（rect）だけ。魚眼は画角の端の角度が一定なので fig_camera_cover で見せる")
    E = cl.resolve_plan(sc); x0, x1, z0, z1 = cl.room(E); a = math.radians(c["pan"]); d = (math.sin(a), math.cos(a)); ts = [((x1 if d[0] > 0 else x0) - c["pos"][0]) / d[0] if abs(d[0]) > 1e-9 else 1e9, ((z1 if d[1] > 0 else z0) - c["pos"][2]) / d[1] if abs(d[1]) > 1e-9 else 1e9]; R = rmax or min(ts) / 1000
    room = next((e["p"].get("h", 2700) / 1000 for e in E if e["sym"] == "room"), max(H, 2.4)); plt = dp._plt(); fig, ax = plt.subplots(figsize=size); ax._nogrid = True
    ray = lambda ang: (R, H + R * math.tan(math.radians(ang))) if abs(ang) < 89.9 else (0, 0); up, lo = t + v / 2, t - v / 2; n0 = H / math.tan(math.radians(-lo)) if lo < 0 else None
    q = [(0, H)]; pu = ray(up); q += [(min(R, (room - H) / math.tan(math.radians(up))), room), (R, room)] if up > 0 and pu[1] > room else [(R, max(0, pu[1]))] if pu[1] > 0 else [(H / math.tan(math.radians(-up)), 0)]; q += [(R, 0), (n0, 0)] if n0 is not None and n0 < R and pu[1] > 0 else [(n0, 0)] if n0 is not None and n0 < R else [(R, ray(lo)[1])]
    ax.add_patch(Polygon(q, closed=True, fc=FIT, alpha=.16, ec="none", zorder=1)); ax.add_patch(Polygon(q, closed=True, fc="none", ec=FIT, lw=1.4, zorder=3)); ax.plot([0, min(R, H / math.tan(math.radians(-t)) if t < 0 else R)], [H, H + min(R, H / math.tan(math.radians(-t)) if t < 0 else R) * math.tan(math.radians(t))], color=FIT, lw=LW_REF, ls=BASE_LS, zorder=3)
    ax.axhline(0, color=INK, lw=1.2); ax.axhline(room, color=BASE, lw=1); ax.plot([0], [H], "s", color=FIT, ms=9, mec="white", zorder=5); out = {}; lab = []
    for h, name in heights:
        n, f = cc.near_far(H * 1000, t, v, h); n = max(0, n / 1000); f = min(R, f / 1000) if f is not None else R; out[h] = (n, f); ax.axhline(h / 1000, color=MUTE, lw=1, ls=BASE_LS, zorder=2); ax.plot([n, f], [h / 1000] * 2, color=EST, lw=3, solid_capstyle="butt", zorder=4); lab.append(f"{name}：{fmt(n, 1)}〜{fmt(f, 1)} m")
    ax.set(xlim=(-.25, R * 1.01), ylim=(-.1, room + .12), xlabel="カメラの真下からの水平距離 [m]"); ylabel_top(ax, "床からの高さ [m]")
    ax.annotate(f"高さ {fmt(H, 2)} m・見下ろし {fmt(-t, 0)} deg・縦の画角 {fmt(v, 0)} deg", (1, 1), xycoords="axes fraction", xytext=(0, 5), textcoords="offset points", ha="right", va="bottom", fontsize=9, color=MUTE); ax.annotate("橙：写る範囲　" + "、".join(lab), (1, 0), xycoords="axes fraction", xytext=(0, -40), textcoords="offset points", ha="right", va="top", fontsize=9, color=INK)
    di.cam_basis(ax, sc, y=-54); return finish(fig, caption, no, synthetic), out


def fig_camera_seats(scene, cam, *, pid=None, caption="", no=None, size=None, synthetic=False, front="黒板"):
    """席ごとの、顔の幅（160 mm）に当たる画素数。全部の席に人が座ったとして、前の人や物に目が隠れる席・画角の外の席は ×。戻り値は (fig, {写る席の数, 席の数, 最小, 最大})。"""
    sc = _scene(scene); sc = {**sc, "props": [{**p, "occupied": True} if p["kind"] in ("school_rows", "lecture_bench") else p for p in sc["props"] if not (p["kind"] == "person" and "hip_r" in str(p.get("at", "")))]}
    S = cc.seats(sc, pid); T = cc.targets(sc, cam, S); R, C = max(s[0][0] for s in S), max(s[0][1] for s in S); val = {t["name"]: t["face_px"] if t["state"] == "写る" else None for t in T}; hid = {k for k, v in val.items() if v is None}; ok = [v for v in val.values() if v is not None]
    fig = di.fig_seats(R, C, val, label="顔の幅の画素数 [px]", range=(0, max(ok)), hidden=hid, hidden_ja="目が画角の外か、人や物に隠れる", front=front, caption=caption, no=no, size=size, synthetic=synthetic); di.cam_basis(fig.axes[0], sc, y=-56); return fig, {"seen": len(ok), "seats": len(T), "min": min(ok), "max": max(ok)}
