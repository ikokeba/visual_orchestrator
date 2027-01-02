"""室内の環境と空調の図（dataplots の仲間。同じ色・同じ書体・同じ検査）。計算は calc_indoor.py。

  import dataplots as dp, indoor as di
  dp.setup(["NotoSansJP-400.ttf", "NotoSansJP-700.ttf"])
  fig = di.fig_plan("office_floor.json", caption="架空の執務室の平面")          # 3D の場面（scene3d）と同じ JSON から描く
  dp.save(fig, "figs/plan")

| 見せたい関係 | 関数 |
|---|---|
| どこに何があるか（平面） | fig_plan(scene) |
| 空間の分布（温度・CO2・照度・風速） | fig_plan(scene, field=…)、縦の断面は fig_section(…) |
| 席ごとの値（教室・講義室） | fig_seats(rows, cols, values) |
| 高さ方向の分布 | fig_profile({名前: (高さ, 値の表)}) |
| 在室・設備・室内の値の移り変わり | fig_stack(t, panels) |
| 換気回数（CO2 の減衰） | fig_decay(t_h, co2, co2_out) |
| 快適性の予測 | fig_pmv(points)、区分の割合は fig_categories(…) |
| 予測と申告のずれ | fig_tsv_pmv(rows) |
| 湿り空気の状態と変化 | fig_psychro(points, paths) |
| 日 × 時刻の一覧 | fig_carpet(days, hours, values) |
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np

import calc_camera as cc
import calc_indoor as ci
import calc_layout as cl
from calc_robot import PACKS   # 部品パックの場所（台帳・色の段）。zip で束ねてあれば、ここで開く
import dataplots as dp
from calc_layout import resolve_plan
from dataplots import AUX, BAND, BASE, BASE_LS, EST, FIT, GRID, INK, LW_AUX, LW_DATA, LW_REF, MUTE, fit23, finish, fmt, legend_top, panel_label, ylabel_top

WARM = "#b9431c"


def scale_stops(name="temp"):
    """3D の部品・操作版と同じ色の段（packs/scales.json）。"""
    return json.loads((PACKS / "scales.json").read_text(encoding="utf-8"))[name]


def cmap(name="temp"):
    from matplotlib.colors import LinearSegmentedColormap
    c = LinearSegmentedColormap.from_list(f"vo_{name}", scale_stops(name)); c.set_bad((1, 1, 1, 0)); return c


def _on(c):   # 色の面に載せる字の色。白と墨のうち、明るさの比（WCAG のコントラスト比）が大きい方
    from matplotlib.colors import to_rgb
    L = lambda c: sum(k * (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for k, v in zip((.2126, .7152, .0722), to_rgb(c))); a = L(c); return "white" if 1.05 / (a + .05) >= (a + .05) / (L(INK) + .05) else INK


def _halo(texts):   # 分布の上の等値線の数字。下の色に左右されないよう白で縁取る
    from matplotlib.patheffects import withStroke
    for t in texts: t.set_path_effects([withStroke(linewidth=2.6, foreground="white")])


def _cbar(fig, im, ax, label, pad=.02):
    (x0, x1), (y0, y1) = ax.get_xlim(), ax.get_ylim(); cb = fig.colorbar(im, ax=ax, fraction=.032, pad=pad, aspect=max(24, 30 * abs(y1 - y0) / abs(x1 - x0)) if ax.get_aspect() in (1, "equal") else 24); cb.outline.set_visible(False); cb.ax.tick_params(length=3)
    cb.ax._hbar = True; ylabel_top(cb.ax, label); cb.ax._ytop_text.set_ha("right"); cb.ax._ytop_text.xy = (1, 1); cb.ax._ytop_text.set_x(1); return cb


def _heat_spec(title, x, y, xs, ys, V, label, rng, scale, **kw):
    V = np.asarray(V, float)
    return {"kind": "heat", "title": title, "x": dp._axis(x), "y": dp._axis(y), "v": dp._axis(label), "xs": [round(float(a), 4) for a in xs], "ys": [round(float(a), 4) for a in ys],
            "values": [[None if not np.isfinite(a) else round(float(a), 3) for a in r] for r in V], "range": [float(rng[0]), float(rng[1])], "stops": scale_stops(scale), **kw}


def _range(V, rng, scale):
    """色の範囲。temp（2 方向）は中央を真ん中に置く。"""
    if rng: return tuple(rng)
    lo, hi = np.nanpercentile(V, [2, 98])
    return (float(lo), float(hi)) if scale != "temp" else (float(np.nanmedian(V) - max(hi - np.nanmedian(V), np.nanmedian(V) - lo)), float(np.nanmedian(V) + max(hi - np.nanmedian(V), np.nanmedian(V) - lo)))


# ── 平面図 ───────────────────────────────────────────

def _poly(ax, e, pts, **kw):
    from matplotlib.patches import Polygon
    q = [cl.rot(a, b, e["rot"]) for a, b in pts]; ax.add_patch(Polygon([((e["x"] + a) / 1000, (e["z"] + b) / 1000) for a, b in q], closed=True, **kw))


def _circ(ax, e, r, dx=0, dz=0, **kw):
    from matplotlib.patches import Circle
    a, b = cl.rot(dx, dz, e["rot"]); ax.add_patch(Circle(((e["x"] + a) / 1000, (e["z"] + b) / 1000), r / 1000, **kw))


def _symbol(ax, e, faint):
    w, d, s = e["w"] / 2, e["d"] / 2, e["sym"]; box = lambda a=w, b=d, x=0, z=0: [(x - a, z - b), (x + a, z - b), (x + a, z + b), (x - a, z + b)]
    F = dict(fc="#ffffff" if not faint else "none", ec=BASE, lw=1.0); H = dict(fc=(*dp._rgb(AUX), .12) if not faint else "none", ec=AUX, lw=1.3, zorder=5)
    if s in ("rect", "desk", "small", "table", "sofa"): _poly(ax, e, box(), zorder=2 if s != "small" else 3, **F)
    if s == "desk" and e["kind"] == "desk_bench":
        n = e["p"].get("n", 2); W = e["w"]
        _poly(ax, e, box(w, 12), fc=BASE, ec="none", zorder=3)
        for i in range(1, n): _poly(ax, e, box(4, d, -w + W / n * i), fc=BASE, ec="none", zorder=3)
    elif s == "chair": _poly(ax, e, box(w * .74, d * .7, 0, d * .12), zorder=1, **F); _poly(ax, e, box(w * .74, d * .13, 0, -d * .8), fc=BASE, ec="none", zorder=1)
    elif s == "round": _circ(ax, e, w, zorder=2, **F)
    elif s == "plant": _circ(ax, e, w * .8, fc="#e3e7ec" if not faint else "none", ec=BASE, lw=1, zorder=2)
    elif s == "board": _poly(ax, e, box(w, 40), fc=MUTE, ec="none", zorder=3)
    elif s == "dot": _circ(ax, e, max(w, 40), zorder=3, **F)
    elif s == "person": _poly(ax, e, [(math.cos(t) * 240, math.sin(t) * 140) for t in np.linspace(0, 2 * math.pi, 24, endpoint=False)], fc=INK, ec="white", lw=.8, zorder=6); _circ(ax, e, 95, fc=INK, ec="white", lw=1, zorder=7)
    elif s == "cassette":
        _poly(ax, e, box(), **H); _poly(ax, e, box(w * .5, d * .5), fc="none", ec=AUX, lw=1, zorder=6)
        for q in range(4): a = [(-w * .55, w * .72), (w * .55, w * .72), (w * .55, w * .84), (-w * .55, w * .84)]; _poly(ax, e, [cl.rot(*v, 90 * q) for v in a], fc=AUX, ec="none", zorder=6)
    elif s == "unit_gray": _poly(ax, e, box(), zorder=5, **F); _poly(ax, e, [(-w, -d), (w, d)], fc="none", ec=BASE, lw=1, zorder=5)
    elif s == "booth": _poly(ax, e, box(w - 550, d - 50), zorder=2, **F); [_poly(ax, e, box(300, d, k * (w - 300)), zorder=2, **F) for k in (-1, 1)]; [_poly(ax, e, box(60, d, k * (w - 60)), fc=BASE, ec="none", zorder=3) for k in (-1, 1)]
    elif s == "seats":
        p = e["p"]; W, _, D = cl.size_of(p); W = W if e["kind"] == "school_rows" else W / p.get("n", 3)
        for _, _, x, z, _ in cl.rows_of(p): _poly(ax, e, box(W / 2, D / 2, x, z), zorder=2, **F); _poly(ax, e, box(180, 170, x, z - 410), zorder=1, **F); _poly(ax, e, box(180, 30, x, z - 590), fc=BASE, ec="none", zorder=1)
    elif s == "unit": _poly(ax, e, box(), **H); _poly(ax, e, [(-w, -d), (w, d)], fc="none", ec=AUX, lw=1, zorder=6)
    elif s in ("diffuser", "grille"): _poly(ax, e, box(), **H); [_poly(ax, e, q, fc="none", ec=AUX, lw=1, zorder=6) for q in ([(-w, -d), (w, d)], [(-w, d), (w, -d)])[:2 if s == "diffuser" else 1]]
    elif s == "line": _poly(ax, e, box(), fc=AUX, ec="none", zorder=5)
    elif s == "light": _poly(ax, e, box(), fc="none", ec=BASE, lw=1, ls=(0, (3, 2)), zorder=4)
    elif s == "sensor": _circ(ax, e, 110, fc=EST, ec="white", lw=1.2, zorder=8)
    elif s == "robot": _circ(ax, e, max(w, d, 90), fc=EST, ec="white", lw=1.2, zorder=8)
    elif s == "duct":
        P = e["p"].get("path") or []; W = (e["p"].get("section") or [400])[0] / 2
        for a, b in zip(P, P[1:]):
            dx, dz = b[0] - a[0], b[2] - a[2]; L = math.hypot(dx, dz)
            if L > 1: nx, nz = -dz / L * W, dx / L * W; _poly(ax, {**e, "x": 0, "z": 0, "rot": 0}, [(a[0] + nx, a[2] + nz), (b[0] + nx, b[2] + nz), (b[0] - nx, b[2] - nz), (a[0] - nx, a[2] - nz)], **H)


def _camera(ax, c, scene, lim, plane=None):
    """カメラの記号（向きの三角。魚眼と全周は二重の円）と画角の輪郭。plane [mm] を渡すと床からその高さの面での輪郭（物は見ない）、None なら横の画角の扇（光軸の高さでの左右の端）。"""
    from matplotlib.patches import Circle, Polygon, Wedge
    x, _, z = (v / 1000 for v in c["pos"]); a = math.radians(c["pan"]); f = (math.sin(a), math.cos(a)); r = (f[1], -f[0]); S = .035 * (lim[1] - lim[0])
    if c["proj"] != "rect": ax.add_patch(Circle((x, z), S * .55, fc="white", ec=FIT, lw=1.6, zorder=8)); ax.add_patch(Circle((x, z), S * .25, fc=FIT, ec="none", zorder=8))
    else: ax.add_patch(Polygon([(x - f[0] * S * .5, z - f[1] * S * .5), (x + f[0] * S * .6 + r[0] * S * .5, z + f[1] * S * .6 + r[1] * S * .5), (x + f[0] * S * .6 - r[0] * S * .5, z + f[1] * S * .6 - r[1] * S * .5)], closed=True, fc=FIT, ec="white", lw=1, zorder=8))
    L = dict(ec=FIT, lw=1.3, ls=(0, (4, 2)), zorder=6)
    if plane is not None:
        X, Z = np.linspace(lim[0], lim[1], 121), np.linspace(lim[2], lim[3], 121); V = np.array([[cc.margin(c, [u * 1000, plane, w * 1000]) for u in X] for w in Z], float)
        if V.min() < 0 < V.max(): ax.contour(X, Z, V, levels=[0], colors=FIT, linewidths=1.3, linestyles=[(0, (4, 2))], zorder=6)
    elif c["proj"] != "rect":
        if c["range"]: ax.add_patch(Circle((x, z), c["range"] / 1000, fc=(*dp._rgb(FIT), .1), **L))
    elif abs(c["tilt"]) < 60:
        h = math.degrees(math.atan(math.tan(math.radians(c["fov"][0] / 2)) / math.cos(math.radians(c["tilt"])))); R = (c["range"] or 2.2 * max(lim[1] - lim[0], lim[3] - lim[2]) * 1000) / 1000 * math.cos(math.radians(c["tilt"])); ax.add_patch(Wedge((x, z), R, 90 - c["pan"] - h, 90 - c["pan"] + h, fc=(*dp._rgb(FIT), .1), clip_on=True, **L))


COVER = {"one": (FIT, .22), "two": (FIT, .42), "hid": (INK, .42)}


def _cover(ax, r):
    """写る範囲の升を色の面で敷く（calc_camera.cover の戻り値）。"""
    a = np.zeros((len(r["cells"]), len(r["cells"][0]), 4))
    for j, row in enumerate(r["cells"]):
        for i, ch in enumerate(row):
            k = "hid" if ch == "x" else "one" if ch == "1" else "two" if ch in "23456789" else None
            if k: a[j, i] = (*dp._rgb(COVER[k][0]), COVER[k][1])
    x0, z0, nz, nx = r["x0"] / 1000, r["z0"] / 1000, *a.shape[:2]; ax.imshow(a, extent=(x0, x0 + nx * r["sx"] / 1000, z0 + nz * r["sz"] / 1000, z0), interpolation="nearest", aspect="equal", zorder=.6)


def _room(ax, e, faint):
    w, d = e["w"] / 2, e["d"] / 2; T = 100; P = e["p"]; op = {}
    for o in P.get("openings", []): op.setdefault(o["wall"], []).append(o)
    if not faint: _poly(ax, e, [(-w, -d), (w, -d), (w, d), (-w, d)], fc="#f6f7f9", ec="none", zorder=0)
    side = {"back": ((-w - T, w + T), lambda u, v: (u, -d - v)), "front": ((-w - T, w + T), lambda u, v: (u, d + v)), "left": ((-d - T, d + T), lambda u, v: (-w - v, u)), "right": ((-d - T, d + T), lambda u, v: (w + v, u))}
    for k, ((a, b), f) in side.items():
        real = k in P.get("walls", ["back", "left"])   # 3D で開けてある壁は、細い線で部屋の境だけ示す
        cuts = sorted((o.get("at", 0) - o.get("w", 900) / 2, o.get("at", 0) + o.get("w", 900) / 2, o["type"]) for o in op.get(k, [])); x = a
        if not real: _poly(ax, e, [f(a, 0), f(b, 0), f(b, T * .2), f(a, T * .2)], fc=BASE, ec="none", zorder=4); continue
        for c0, c1, ty in cuts + [(b, b, "")]:
            if c0 > x: _poly(ax, e, [f(x, 0), f(c0, 0), f(c0, T), f(x, T)], fc=INK, ec="none", zorder=4)
            if c1 > c0 and ty in ("window", "glass"): _poly(ax, e, [f(c0, 0), f(c1, 0), f(c1, T), f(c0, T)], fc="white", ec=INK, lw=.9, zorder=4)
            if c1 > c0 and ty == "door":
                n = 14; W = c1 - c0; _poly(ax, e, [f(c0, 0)] + [f(c0 + W * math.cos(t), -W * math.sin(t)) for t in np.linspace(0, math.pi / 2, n)], fc="none", ec=BASE, lw=.9, zorder=3)
            x = c1


def _plan_labels(ax, E, lim, pt_m):
    """平面図の名前。機器・人・ほかの名前に重ならない近くの場所を選び、離れたときは細い線でつなぐ。pt_m は 1 m が何ポイントか。"""
    def half(e): a = math.radians(e["rot"]); w, d = (220, 220) if e["sym"] == "sensor" else (320, 320) if e["sym"] == "camera" else (e["w"], e["d"]); c, s = abs(math.cos(a)), abs(math.sin(a)); return (w * c + d * s) / 2000, (w * s + d * c) / 2000
    hit = lambda a, b: max(0, min(a[1], b[1]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[2], b[2]))
    top = {"camera", "cassette", "unit", "diffuser", "grille", "line", "sensor", "robot", "person"}; ob = []; put = []
    for e in E:
        if e["sym"] in ("room", "none", "arrow", "duct", "seats"): continue
        hx, hz = (max(v, .15) for v in half(e)); ob.append(((e["x"] / 1000 - hx, e["x"] / 1000 + hx, e["z"] / 1000 - hz, e["z"] / 1000 + hz), 60 if e["sym"] in top else 6))
    L = [e for e in E if e["p"].get("label_ja") and e["sym"] not in ("room", "none", "arrow")]
    for e in sorted(L, key=lambda e: e["sym"] not in top):
        t = e["p"]["label_ja"]; w, h = (sum(.55 if ord(c) < 0x2000 else 1 for c in t) * 9 + 5) / pt_m, 14 / pt_m; x, z = e["x"] / 1000, e["z"] / 1000; hx, hz = half(e); best = None
        for g in (.06, .3, .6, .9, 1.2, 1.6, 2.0):
            for i, (a, b, u) in enumerate([(0, 1, 0), (0, -1, 0), (1, 0, 0), (-1, 0, 0), (1, 1, 0), (-1, 1, 0), (1, -1, 0), (-1, -1, 0)] + [(0, b, u) for b in (1, -1) for u in (.5, -.5)] * int(hx > w)):
                cx, cz = x + a * (hx + g + w / 2) + u * hx, z + b * (hz + g + h / 2); q = (cx - w / 2, cx + w / 2, cz - h / 2, cz + h / 2)
                out = q[0] < lim[0] + .25 or q[1] > lim[1] - .25 or q[2] < lim[2] + .25 or q[3] > lim[3] - .25
                c = g + .02 * i + 50 * out + sum(k * hit(q, o) / (w * h) for o, k in ob) + sum(60 * hit(q, o) / (w * h) for o in put)
                if best is None or c < best[0]: best = (c, g, a, b, cx, cz, q)
        _, g, a, b, cx, cz, q = best; put.append(q)
        if g > .1 and e["sym"] in top:
            r = .11 if e["sym"] == "sensor" else .15 if e["sym"] == "camera" else 0; ax.plot([x + a * (r or hx), cx - a * w / 2], [z + b * (r or hz), cz - b * h / 2], color=INK, lw=.9, zorder=8.5, gid="aux")
        ax.text(cx, cz, t, ha="center", va="center", fontsize=9, color=INK, zorder=9, bbox=dict(boxstyle="square,pad=.12", fc="white", ec="none", alpha=.92))


def fig_plan(scene, *, field=None, cover=None, cameras=True, labels=True, caption="", no=None, size=None, synthetic=False, contour=None, crop=None):
    """平面図（上から見下ろす。x は右、z は手前＝下）。scene は scene3d の場面の JSON（パスか dict）。3D の絵と同じ定義から描くので、位置がずれない。
    灰＝什器、青＝空調・換気、橙＝センサーとロボット、墨＝人と壁。天井の機器も重ねて描く。
    field={"x": [m…], "z": [m…], "values": [[…]], "label": "気温 [°C]", "scale": "temp"|"conc"|"lux"|"speed", "range": [下, 上], "vectors": [[x, z, u, w]…]（m と m/s）, "vref": 0.2}
    を渡すと、値の分布を色の面で敷き、什器は輪郭だけにする。場面に cam_coverage があるか cover=calc_camera.cover(…) を渡すと、写る範囲と物に隠れる範囲を敷く。緑の三角がカメラ、緑の破線が画角の輪郭（写る範囲を敷く図では同じ高さの面、それ以外は横の画角の扇。どちらも物は見ない）。contour=[値…] で等値線を足す。crop=[x0, x1, z0, z1]（m）。"""
    sc = scene if isinstance(scene, dict) else json.loads(Path(scene).read_text(encoding="utf-8")); E = resolve_plan(sc); plt = dp._plt()
    cov = next((p for p in sc["props"] if p["kind"] == "cam_coverage"), None); cams = cc.cameras(sc, E) if cameras else {}
    if cover is None and cov and not field: cover = cc.cover(sc, cov.get("cams"), plane=cov.get("plane", 1100), step=cov.get("step", 100), area=cov.get("area"))
    R = [e for e in E if e["sym"] == "room"]; xs = [e["x"] + s * e["w"] / 2 for e in (R or E) for s in (-1, 1)]; zs = [e["z"] + s * e["d"] / 2 for e in (R or E) for s in (-1, 1)]
    x0, x1, z0, z1 = crop or ((min(xs) - 250) / 1000, (max(xs) + 250) / 1000, (min(zs) - 250) / 1000, (max(zs) + 250) / 1000)
    fig, ax = plt.subplots(figsize=size or (7.2, 7.2 * (z1 - z0) / (x1 - x0) * (.9 if field else 1) + .7)); ax._nogrid = True
    if field:
        V = np.asarray(field["values"], float); X, Z = np.asarray(field["x"], float), np.asarray(field["z"], float); sname = field.get("scale", "temp"); rng = _range(V, field.get("range"), sname)
        hx, hz = (X[1] - X[0]) / 2, (Z[1] - Z[0]) / 2
        im = ax.imshow(V, extent=(X[0] - hx, X[-1] + hx, Z[-1] + hz, Z[0] - hz), cmap=cmap(sname), vmin=rng[0], vmax=rng[1], aspect="equal", interpolation="bilinear", zorder=.5)
        if contour: c = ax.contour(X, Z, V, levels=contour, colors=INK, linewidths=.9, zorder=1); _halo(ax.clabel(c, fmt=lambda v: fmt(v, 1), fontsize=9, colors=INK))
        _vectors(ax, field)
    for e in E: (_room if e["sym"] == "room" else _symbol)(ax, e, bool(field))
    if cover: _cover(ax, cover)
    for c in cams.values():
        if not cover or c["id"] in cover["cams"]: _camera(ax, c, sc, (x0, x1, z0, z1), cover["plane"] if cover else None)
    eye = {id(e): cc._cam(e, E)["pos"] for e in E if cameras and cc.is_cam(e["p"])}   # カメラの名前は、取り付けの所でなくレンズの所から引く
    if labels: _plan_labels(ax, [{**e, "x": eye[id(e)][0], "z": eye[id(e)][2]} if id(e) in eye else e for e in E], (x0, x1, z0, z1), fig.get_size_inches()[0] * 72 * (.78 if field else .88) / (x1 - x0))
    ax.set(xlim=(x0, x1), ylim=(z1, z0), aspect="equal", xlabel="x [m]"); ylabel_top(ax, "z [m]")
    from matplotlib.patches import Patch
    syms = {e["sym"] for e in E}; h = [Patch(fc=(*dp._rgb(AUX), .15), ec=AUX, label="空調・換気")] * bool(syms & {"cassette", "unit", "duct", "diffuser", "grille", "line"}) + [Patch(fc=EST, label="センサー" if "robot" not in syms else "ロボット")] * bool(syms & {"sensor", "robot"}) + [Patch(fc=INK, label="人")] * ("person" in syms) + [Patch(fc=FIT, label="カメラ（破線は画角）")] * bool(cams)
    if cover:
        t = "".join(cover["cells"]); pc = lambda k: f"{fmt(100 * cover['frac'][k], 0)} %"; h = [Patch(fc=FIT, label="カメラ（破線は画角）")] + [Patch(fc=COVER["one"][0], alpha=COVER["one"][1], label=f"写る {pc('seen')}")] + [Patch(fc=COVER["two"][0], alpha=COVER["two"][1], label=f"うち 2 台以上 {pc('multi')}")] * (cover["frac"]["multi"] > 0) + [Patch(fc=INK, alpha=COVER["hid"][1], label=f"物に隠れる {pc('hidden')}")]
    if h and not field: ax.legend(handles=h, loc="lower right", bbox_to_anchor=(1, 1.02), ncol=2 if len(h) == 4 else 3, fontsize=9, borderaxespad=0)
    if cams: cam_basis(ax, sc, cover["plane"] if cover else None)
    if field:
        _cbar(fig, im, ax, field["label"]); dp._spec(fig, _heat_spec(caption, "x [m]", "z [m]", X, Z, V, field["label"], rng, sname, aspect="equal", flipY=True))
    return finish(fig, caption, no, synthetic)


def cam_basis(ax, sc, plane=None, y=-41):
    """カメラの図の右下に、値の根拠を書く。場面の JSON に "camera_basis" があればその文（例「計算（仕様書の画角）」）、無ければ実機の写りでないことを書く。"""
    t = sc.get("camera_basis") or "計算（画角と物の外形。実機の写りではない）"; ax.annotate((f"床から {fmt(plane / 1000, 2)} m の面　" if plane else "") + t, (1, 0), xycoords="axes fraction", xytext=(0, y), textcoords="offset points", ha="right", va="top", fontsize=9, color=MUTE)


def _vectors(ax, field):
    v = field.get("vectors")
    if not v: return
    v = np.asarray(v, float); ref = field.get("vref", .2); L = field.get("vlen", .5)   # vref [m/s] を長さ vlen [m] で描く
    q = ax.quiver(v[:, 0], v[:, 1], v[:, 2], v[:, 3], angles="xy", scale_units="xy", scale=ref / L, color=INK, width=.0028, headwidth=4, headlength=4.5, zorder=3)
    ax.quiverkey(q, .7, 1.05, ref, f"{fmt(ref, 1)} m/s", labelpos="W", coordinates="axes", color=INK, labelcolor=INK, fontproperties={"size": 9})


def fig_section(u, h, values, *, label, scale="temp", range=None, vectors=None, vref=.2, vlen=.5, contour=None, ulabel="奥行 [m]", hlabel="高さ [m]", lines=(), caption="", no=None, size=(7.2, 3.4), synthetic=False):
    """縦の断面の分布。u は水平の位置 [m]、h は高さ [m]、values は 行＝高さ・列＝水平の表（測っていない所は None か NaN）。vectors は [[u, h, 速度u, 速度h]…]（m/s）。
    lines=[(高さ, "名前")] は横の補助線（座った人の頭 1.1 m など）。"""
    plt = dp._plt(); fig, ax = plt.subplots(figsize=size); ax._nogrid = True; V = np.array([[np.nan if a is None else a for a in r] for r in values], float); U, Hh = np.asarray(u, float), np.asarray(h, float); rng = _range(V, range, scale)
    hu, hh = (U[1] - U[0]) / 2, (Hh[1] - Hh[0]) / 2
    im = ax.imshow(V, extent=(U[0] - hu, U[-1] + hu, Hh[0] - hh, Hh[-1] + hh), origin="lower", cmap=cmap(scale), vmin=rng[0], vmax=rng[1], aspect="equal", interpolation="bilinear")
    if contour: c = ax.contour(U, Hh, V, levels=contour, colors=INK, linewidths=.9); _halo(ax.clabel(c, fmt=lambda v: fmt(v, 1), fontsize=9, colors=INK))
    _vectors(ax, {"vectors": vectors, "vref": vref, "vlen": vlen})
    for y, t in lines: ax.axhline(y, color=INK, ls=BASE_LS, lw=LW_REF)
    if lines: ax.annotate("点線：" + "、".join(t for _, t in lines), (1, 0), xycoords="axes fraction", xytext=(0, -24), textcoords="offset points", ha="right", va="top", fontsize=9, color=INK)   # 名前は分布と矢印に重ねず、図の下に置く
    ax.set(xlabel=ulabel); ylabel_top(ax, hlabel); _cbar(fig, im, ax, label)
    dp._spec(fig, _heat_spec(caption, ulabel, hlabel, U, Hh, V, label, rng, scale, aspect="equal"))
    return finish(fig, caption, no, synthetic)


def fig_seats(rows, cols, values, *, label, scale="score", range=None, dec=0, hidden=(), front="黒板", hidden_ja="隠れて写らない", caption="", no=None, size=None, synthetic=False):
    """席ごとの値（教室・講義室）。上が前、1 列目は前を向いた人の左。values は {(行, 列): 値}。hidden に入れた席は ×（値なし）。1 席 1 つの値だけを塗り、席の間は補間しない。"""
    from matplotlib.patches import Rectangle
    plt = dp._plt(); fig, ax = plt.subplots(figsize=size or (.85 * cols + 1.7, .62 * rows + 1.3)); ax._nogrid = True; v = [x for x in values.values() if x is not None]; lo, hi = range or (min(v), max(v)); cm = cmap(scale); M = np.full((rows, cols), np.nan)
    for (r, c), x in values.items():
        if x is not None and (r, c) not in hidden: M[r - 1, c - 1] = x
    im = ax.imshow(M, cmap=cm, vmin=lo, vmax=hi, aspect="auto", extent=(.5, cols + .5, rows + .5, .5), interpolation="nearest")
    for r in np.arange(1, rows + 1):
        for c in np.arange(1, cols + 1):
            x = M[r - 1, c - 1]; ax.add_patch(Rectangle((c - .5, r - .5), 1, 1, fc="none" if np.isfinite(x) else "#f1f2f4", ec="white", lw=4, gid="band")); ax.text(c, r, fmt(x, dec) if np.isfinite(x) else "×" if (r, c) in hidden else "−", ha="center", va="center", fontsize=10, color=_on(cm((x - lo) / ((hi - lo) or 1))[:3]) if np.isfinite(x) else MUTE)
    ax.set(xticks=np.arange(1, cols + 1), yticks=np.arange(1, rows + 1), xlabel="列（前を向いた人の左から）"); ax.tick_params(length=0); [s.set_visible(False) for s in ax.spines.values()]; ylabel_top(ax, f"行（上が前・{front}の側）"); _cbar(fig, im, ax, label)
    if hidden: ax.annotate(f"×：{hidden_ja}", (1, 0), xycoords="axes fraction", xytext=(0, -38), textcoords="offset points", ha="right", va="top", fontsize=9, color=MUTE)
    dp._spec(fig, _heat_spec(caption, "列", "行", np.arange(1, cols + 1), np.arange(1, rows + 1), M, label, (lo, hi), scale, flipY=True))
    return finish(fig, caption, no, synthetic)


# ── 高さ方向 ──────────────────────────────────────────

def fig_profile(groups, *, xlabel="気温 [°C]", hlabel="床からの高さ [m]", caption="", no=None, size=None, synthetic=False, limit=None):
    """高さ方向の分布。groups={名前: (高さの列 [m], 表 n×高さの数)}。淡い線＝1 点ずつ、濃い線と点＝中央値、横の棒＝四分位範囲。枠は名前ごと。
    limit=3 のように渡すと「頭と足首の差が limit [K] を超えた割合」を枠に書く（高さの最初と最後の差）。"""
    plt = dp._plt(); k = len(groups); fig, axs = plt.subplots(1, k, figsize=size or (min(7.2, 3.6 * k), 3.6), sharey=True, sharex=True); axs = np.atleast_1d(axs); charts = []
    for i, (ax, (name, (h, T))) in enumerate(zip(axs, groups.items())):
        h = np.asarray(h, float); T = np.asarray(T, float); m = np.nanmedian(T, 0); q1, q3 = np.nanpercentile(T, [25, 75], axis=0); step = max(1, len(T) // 60)
        from matplotlib.collections import LineCollection
        ax.add_collection(LineCollection([np.c_[r, h] for r in T[::step]], colors=BASE, linewidths=.7, alpha=.35))
        ax.plot(m, h, color=INK, lw=LW_DATA); ax.errorbar(m, h, xerr=[m - q1, q3 - m], fmt="o", color=INK, mfc="white", mec=INK, ms=7, mew=1.6, elinewidth=1.6, capsize=4, ls="None")
        ax.set(xlabel=xlabel, ylim=(0, max(h) * 1.25), yticks=h); dy = T[:, -1] - T[:, 0]
        if i == 0: ylabel_top(ax, hlabel)
        else: ax._ytop = hlabel
        t = f"n = {len(T):,}"
        if limit is not None: t += f"\n差が {fmt(limit, 0)} K 超：{fmt(100 * np.mean(dy > limit), 1)} %"
        ax._ytop, keep = None if i else ax._ytop, getattr(ax, "_ytop", None); panel_label(ax, "ABCD"[i] if k > 1 else "", name); ax._ytop = keep or hlabel
        ax.text(.03, .97, t, transform=ax.transAxes, va="top", fontsize=9, color=MUTE)
        charts.append({"kind": "scatter", "identity": False, "title": name, "x": dp._axis(xlabel), "y": dp._axis(hlabel), "series": [{"name": "中央値", "role": "true", "data": [[float(a), float(b), ""] for a, b in zip(m, h)]}, {"name": "第 1 四分位", "role": "ref", "data": [[float(a), float(b), ""] for a, b in zip(q1, h)]}, {"name": "第 3 四分位", "role": "ref", "data": [[float(a), float(b), ""] for a, b in zip(q3, h)]}]})
    allv = np.concatenate([np.asarray(T, float).ravel() for _, T in groups.values()]); lo, hi = np.nanpercentile(allv, [1, 99]); axs[0].set_xlim(lo - .5, hi + .5)
    dp._spec(fig, {"kind": "multi", "title": caption, "charts": charts})
    return finish(fig, caption, no, synthetic)


# ── 時間 ────────────────────────────────────────────

def fig_stack(t, panels, *, bands=(), xlabel="時刻 [h]", caption="", no=None, width=7.2, row_h=1.45, synthetic=False, xticks=None):
    """在室・設備・室内の値を縦に並べ、横軸をそろえる（二重の縦軸を使わない）。
    panels=[{"label": "CO2 濃度 [ppm]", "series": {名前: (値, 役目)}, "kind": "line"|"step"|"fill", "limit": (1000, "基準 1000 ppm"), "zero": True}]。bands=[(t0, t1, "外気の供給あり")]。"""
    plt = dp._plt(); fig, axs = plt.subplots(len(panels), 1, figsize=(width, row_h * len(panels) + .7), sharex=True, gridspec_kw={"height_ratios": [p.get("h", 1) for p in panels]}); axs = np.atleast_1d(axs); t = np.asarray(t, float); charts = []
    for i, (ax, p) in enumerate(zip(axs, panels)):
        for a, b, lab in bands:
            ax.axvspan(a, b, color=BAND, lw=0, zorder=0, gid="band")
            if lab and i == 0: ax.text((a + b) / 2, 1.0, lab, transform=ax.get_xaxis_transform(), ha="center", va="bottom", fontsize=9, color=MUTE)
        ys = []; ser = []
        for name, (y, role) in p["series"].items():
            y = np.asarray(y, float); ys.append(y); s = dp._style(role)
            if p.get("kind") in ("step", "fill"):
                ax.fill_between(t, 0, y, step="post", color=s["color"], alpha=.25, lw=0); ax.step(t, y, where="post", color=s["color"], lw=1.8, gid="aux")
            else: ax.plot(t, y, color=s["color"], ls=s["ls"], lw=s["lw"], label=name)
            ser.append({"name": name, "role": dp._ROLE.get(role, "aux"), "data": dp._pts(t, y)})
        Y = np.concatenate(ys)
        if p.get("limit"): v, lab = p["limit"]; ax.axhline(v, color=BASE, ls=BASE_LS, lw=LW_REF); ax.text(t[-1], v, lab, ha="right", va="bottom", fontsize=9, color=MUTE); Y = np.append(Y, v)
        if p.get("zero") or p.get("kind") in ("step", "fill"): ax.set_ylim(0, np.nanmax(Y) * 1.35 or 1)
        else: fit23(ax, Y)
        if len(p["series"]) > 1: legend_top(ax)
        ylabel_top(ax, p["label"]); ax.yaxis.set_major_locator(plt.MaxNLocator(3, integer=bool(p.get("int"))))
        charts.append({"kind": "line", "height": 150, "title": p["label"].split(" [")[0], "x": dp._axis(xlabel), "y": dp._axis(p["label"]), "band": [[a, b, l] for a, b, l in bands], "series": ser})
    axs[-1].set_xlabel(xlabel); axs[-1].set_xlim(t[0], t[-1])
    if xticks is not None: axs[-1].set_xticks(xticks)
    dp._spec(fig, {"kind": "multi", "group": "stack", "title": caption, "charts": charts})
    return finish(fig, caption, no, synthetic)


def fig_decay(t_h, co2, co2_out, *, caption="", no=None, size=(7.2, 3.0), synthetic=False):
    """トレーサガス減衰法。A：濃度と当てはめ、B：対数の濃度差と直線（傾きの符号を変えた値＝換気回数）。戻り値は (fig, 推定の辞書)。"""
    plt = dp._plt(); r = ci.decay_ach(t_h, co2, co2_out); t = np.asarray(t_h, float); c = np.asarray(co2, float); fig, (a, b) = plt.subplots(1, 2, figsize=size); tt = np.linspace(t[0], t[-1], 120); f = co2_out + (r["c0"] - co2_out) * np.exp(-r["ach"] * tt); ok = c > co2_out
    a.plot(t, c, "o", color=INK, ms=4, mfc="white", mec=INK, mew=1.2, ls="None", label="測定値"); a.plot(tt, f, color=FIT, lw=LW_DATA, label="当てはめ"); a.axhline(co2_out, color=BASE, ls=BASE_LS, lw=LW_REF)
    a.set(xlabel="人が出てからの時間 [h]", ylim=(co2_out * .85, None)); a.set_ylim(co2_out - (c.max() - co2_out) * .25, c.max() + (c.max() - co2_out) * .25); ylabel_top(a, "CO2 濃度 [ppm]"); panel_label(a, "A"); legend_top(a); a.annotate("外気の濃度", (t[0], co2_out), xytext=(0, -4), textcoords="offset points", ha="left", va="top", fontsize=9, color=MUTE)
    y = np.log(c[ok] - co2_out); g = np.log(f - co2_out); b.plot(t[ok], y, "o", color=INK, ms=4, mfc="white", mec=INK, mew=1.2, ls="None"); b.plot(tt, g, color=FIT, lw=LW_DATA); fit23(b, np.r_[y, g])
    b.set(xlabel="人が出てからの時間 [h]"); ylabel_top(b, "ln(室内 − 外気) [−]"); panel_label(b, "B")
    dp._stat(b, f"換気回数 {fmt(r['ach'], 2)} h⁻¹\n95 % 信頼区間 {fmt(r['lo'], 2)}〜{fmt(r['hi'], 2)}\nR² {r['r2']:.3f}・n = {r['n']}")
    dp._spec(fig, {"kind": "line", "title": caption, "x": {"label": "人が出てからの時間", "unit": "h"}, "y": {"label": "CO2 濃度", "unit": "ppm"}, "series": [{"name": "測定値", "role": "true", "data": dp._pts(t, c)}, {"name": "当てはめ", "role": "fit", "data": dp._pts(tt, f)}]})
    return finish(fig, caption, no, synthetic), r


# ── 快適性 ───────────────────────────────────────────

def fig_pmv(points, *, caption="", no=None, size=(7.2, 3.4), synthetic=False, xlim=(-2, 2)):
    """PMV と PPD。points=[{"name", "ta", "tr", "v", "rh", "met", "clo"}]（v は相対風速）か {"name", "pmv"}。帯は ISO 7730 の区分 A・B・C（PMV ±0.2・±0.5・±0.7）。戻り値は (fig, [{name, pmv, ppd, category}])。"""
    plt = dp._plt(); fig, ax = plt.subplots(figsize=size); x = np.linspace(*xlim, 201); res = []
    for k, op in (("C", .35), ("B", .65), ("A", 1)): ax.axvspan(-ci.CATEGORY[k]["pmv"], ci.CATEGORY[k]["pmv"], color=dp._rgb("#d6d8db"), alpha=op, lw=0, zorder=0, gid="band")
    for i, p in enumerate(points):
        m = p["pmv"] if "pmv" in p else ci.pmv_ppd(p["ta"], p["tr"], p["v"], p["rh"], p["met"], p["clo"])[0]; q = ci.ppd_of(m); res.append({"name": p["name"], "pmv": m, "ppd": q, "category": ci.category_of(m)})
    y1 = max([40] + [r["ppd"] * 1.35 for r in res]); k = np.array([ci.ppd_of(v) <= y1 * .84 for v in x]); ax.plot(x[k], [ci.ppd_of(v) for v in x[k]], color=INK, lw=LW_DATA); x = x[k]
    for i, r in enumerate(res):   # 点に番号を振り、名前と値は図の右に並べる（重なりを避ける）
        ax.plot([r["pmv"]], [r["ppd"]], "o", color=EST, ms=8, mfc=EST, mec="white", mew=1.4, zorder=5); ax.annotate(str(i + 1), (r["pmv"], r["ppd"]), xytext=(0 if r["ppd"] < 15 else math.copysign(10, -r["pmv"]), 9 if r["ppd"] < 15 else 2), textcoords="offset points", ha="center", fontsize=10, fontweight="bold", color=INK, zorder=6)
        ax.text(1.03, .97 - .17 * i, f"{i + 1}  {r['name']}\n     PMV {fmt(r['pmv'], 2, True)}・PPD {fmt(r['ppd'], 0)} %・区分 {r['category']}".replace("区分 外", "区分の外"), transform=ax.transAxes, va="top", fontsize=9, color=INK, linespacing=1.35)
    for k, xx in (("A", 0), ("B", .35), ("C", .6)): ax.text(xx, .985, k, transform=ax.get_xaxis_transform(), ha="center", va="top", fontsize=10, color=INK)
    ax.set(xlabel="予測平均温冷感申告 PMV [−]（−3 寒い〜+3 暑い）", xlim=xlim, ylim=(0, y1)); ylabel_top(ax, "予測不満足者率 PPD [%]")
    dp._spec(fig, {"kind": "line", "title": caption, "x": {"label": "PMV", "unit": "−"}, "y": {"label": "PPD", "unit": "%", "dec": 1}, "band": [[-.5, .5, "区分 B"]], "series": [{"name": "PPD", "role": "true", "data": dp._pts(x, [ci.ppd_of(v) for v in x])}]})
    return finish(fig, caption, no, synthetic), res


def fig_categories(rows, *, caption="", no=None, xlabel="時間の割合 [%]（在室の時間に対する）", width=7.2, synthetic=False):
    """区分ごとの時間の割合の積み上げ横棒。rows={名前: [A, B, C, 外]}（時間の数でも割合でもよい。100 % に直す）。B は「A に入らず B に入る」分。"""
    plt = dp._plt(); N = list(rows)[::-1]; fig, ax = plt.subplots(figsize=(width, .5 * len(N) + 1)); ax._hbar = True; col = [AUX, "#6f8fbd", "#b7c6de", "#d9dadc"]; lab = ["区分 A", "区分 B", "区分 C", "区分の外"]
    for y, n in enumerate(N):
        v = np.asarray(rows[n], float); v = 100 * v / v.sum(); x = 0
        for k, a in enumerate(v):
            ax.barh(y, a, left=x, height=.58, color=col[k], ec="white", lw=1.5, label=lab[k] if y == 0 else None)
            if a >= 7: ax.text(x + a / 2, y, fmt(a, 0), ha="center", va="center", fontsize=9, color=_on(col[k]))
            x += a
    ax.set_yticks(range(len(N)), N); ax.set(xlim=(0, 100), xlabel=xlabel); ax.tick_params(axis="y", length=0); ax.spines["left"].set_visible(False)
    ax.legend(loc="lower right", bbox_to_anchor=(1, 1.02), ncol=4, fontsize=9, borderaxespad=0, handlelength=1.2)
    return finish(fig, caption, no, synthetic)


def fig_tsv_pmv(rows, *, caption="", no=None, size=(6.0, 4.2), min_n=30, synthetic=False):
    """実際の申告（TSV）と予測（PMV）のずれ。rows=[{"pmv", "n", "mean", "sd"}]（PMV の段ごと）。点＝平均、縦の棒＝平均の 95 % 信頼区間、点線＝予測どおりの線。n が min_n 未満の段は描かない。"""
    plt = dp._plt(); fig, ax = plt.subplots(figsize=size); R = [r for r in rows if r["n"] >= min_n]; x = np.array([r["pmv"] for r in R]); m = np.array([r["mean"] for r in R]); se = np.array([r["sd"] / math.sqrt(r["n"]) * ci.t_quantile(.975, r["n"] - 1) for r in R]); L = max(2, abs(x).max()) * 1.08
    ax.plot([-L, L], [-L, L], color=BASE, ls=BASE_LS, lw=LW_REF, label="予測どおり（申告 = 予測）"); ax.axhline(0, color=GRID, lw=1)
    ax.errorbar(x, m, yerr=se, fmt="o", color=EST, mfc=EST, mec="white", ms=7, mew=1.2, elinewidth=1.8, capsize=3, ls="None", label="申告の平均と 95 % 信頼区間", zorder=4)
    ax.set(xlim=(-L, L), ylim=(-L, L), aspect="equal", xlabel="予測 PMV [−]"); ylabel_top(ax, "申告 TSV [−]（−3 寒い〜+3 暑い）"); ax.legend(loc="lower right", bbox_to_anchor=(1, 1.02), fontsize=9)
    dp._stat(ax, f"申告 {sum(r['n'] for r in R):,} 件", "tl")
    dp._spec(fig, {"kind": "scatter", "title": caption, "x": {"label": "予測 PMV", "unit": "−", "dec": 2}, "y": {"label": "申告 TSV の平均", "unit": "−", "dec": 2}, "series": [{"name": "申告の平均", "role": "est", "data": [[float(r["pmv"]), float(r["mean"]), f"n = {r['n']}"] for r in R]}]})
    return finish(fig, caption, no, synthetic)


def fig_psychro(points, paths=(), *, zone=None, trange=(0, 40), xmax=25, caption="", no=None, size=(6.8, 4.2), synthetic=False):
    """湿り空気線図（標準大気圧）。points={名前: (乾球温度 °C, 相対湿度 %)}、paths=[(名前, 名前)] は状態の変化の矢印。zone=(t0, t1, rh0, rh1, "名前") は範囲の帯。戻り値は (fig, {名前: {t, rh, x, h}})。"""
    from matplotlib.collections import LineCollection
    from matplotlib.patches import Polygon
    plt = dp._plt(); fig, ax = plt.subplots(figsize=size); t = np.linspace(*trange, 161)
    for rh in range(10, 101, 10):
        x = np.array([ci.humidity_ratio(a, rh) for a in t]); k = x <= xmax; ax.add_collection(LineCollection([np.c_[t[k], x[k]]], colors=INK if rh == 100 else BASE, linewidths=1.8 if rh == 100 else .9))
        if rh in (20, 40, 60, 80, 100): ax.annotate(f"{rh} %", (t[k][-1], x[k][-1]), xytext=(3, 0) if x[k][-1] < xmax * .97 else (0, 3), textcoords="offset points", fontsize=9, color=MUTE, va="center" if x[k][-1] < xmax * .97 else "bottom", ha="left" if x[k][-1] < xmax * .97 else "center", annotation_clip=False)
    if zone:
        t0, t1, r0, r1, lab = zone; tt = np.linspace(t0, t1, 20); ax.add_patch(Polygon([(a, ci.humidity_ratio(a, r0)) for a in tt] + [(a, ci.humidity_ratio(a, r1)) for a in tt[::-1]], fc="#dcdee1", ec="none", alpha=.9, zorder=1)); ax.annotate(lab, (t0, ci.humidity_ratio(t0, r0)), xytext=(0, -6), textcoords="offset points", ha="left", va="top", fontsize=9, color=MUTE, zorder=2, bbox=dict(boxstyle="square,pad=.1", fc="white", ec="none", alpha=.85))
    res = {n: {"t": a, "rh": r, "x": ci.humidity_ratio(a, r), "h": ci.enthalpy(a, ci.humidity_ratio(a, r))} for n, (a, r) in points.items()}
    for a, b in paths: ax.annotate("", (res[b]["t"], res[b]["x"]), (res[a]["t"], res[a]["x"]), arrowprops=dict(arrowstyle="-|>", color=AUX, lw=2, shrinkA=6, shrinkB=6), zorder=4)
    for n, r in res.items(): ax.plot([r["t"]], [r["x"]], "o", color=EST, ms=8, mfc=EST, mec="white", mew=1.4, zorder=5); ax.annotate(f"{n}\n{fmt(r['t'], 0)} °C・{fmt(r['rh'], 0)} %", (r["t"], r["x"]), xytext=(9, -3), textcoords="offset points", fontsize=9, color=INK, va="top", zorder=6, bbox=dict(boxstyle="square,pad=.1", fc="white", ec="none", alpha=.8))
    ax.set(xlim=trange, ylim=(0, xmax), xlabel="乾球温度 [°C]"); ylabel_top(ax, "絶対湿度 [g/kg(DA)]")
    return finish(fig, caption, no, synthetic), res


def fig_carpet(days, values, *, label="CO2 濃度 [ppm]", scale="conc", range=None, caption="", no=None, size=(7.2, 3.4), synthetic=False, tick_every=None):
    """日 × 時刻の一覧（カーペット図）。days は日の名前の列、values は 行＝日・列＝1 日を等分した時刻の表。上が初めの日。"""
    plt = dp._plt(); V = np.asarray(values, float); n, m = V.shape; fig, ax = plt.subplots(figsize=size); ax._nogrid = True; rng = _range(V, range, scale); im = ax.imshow(V, extent=(0, 24, n, 0), aspect="auto", cmap=cmap(scale), vmin=rng[0], vmax=rng[1], interpolation="nearest")
    k = tick_every or max(1, round(n / 8)); ax.set_yticks(np.arange(0, n, k) + .5, [str(d) for d in days[::k]]); ax.set(xticks=np.arange(0, 25, 3), xlabel="時刻 [h]"); ylabel_top(ax, "日付（行）"); _cbar(fig, im, ax, label)
    dp._spec(fig, _heat_spec(caption, "時刻 [h]", "日（番号）", (np.arange(m) + .5) * 24 / m, np.arange(n) + 1, V, label, rng, scale, flipY=True, yNames=[str(d) for d in days]))
    return finish(fig, caption, no, synthetic)
