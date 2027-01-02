"""カメラの計算（標準ライブラリだけ）：向き、画角、写る範囲、物に隠れる所、画素密度。図は camera.py、確かめの値は tools/domain_check.py。

  import json, calc_camera as cc
  sc = json.load(open("classroom.json"))
  cam = cc.cameras(sc)["front"]                      # 位置・向き・画角（3D の部品と同じ定義から）
  cc.see(cam, [0, 1150, 2000])                       # 1 点が画角に入るか、光軸に沿う距離、画素密度 [px/m]
  cov = cc.cover(sc, ["front"], plane=1150)          # 床から 1150 mm の面の、写る・隠れる・画角の外
  cc.fov_of_lens(5.37, 2.8)                          # 撮像素子の幅 [mm] と焦点距離 [mm] → 画角 [deg]

座標は scene3d と同じ（mm、x 右・y 上・z 手前）。部品の前は +z、pan は上から見て左回り（+x の側）が正、tilt は上が正 [deg]。
普通のレンズは中心投影（ピンホール）、魚眼は等距離射影（像の中心からの距離が角度に比例）とし、レンズのゆがみ・ぼけ・明るさは見ない。
"""
from __future__ import annotations

import math

import calc_layout as cl

# 画素密度の段 [px/m]（IEC 62676-4:2025。公開の解説で確かめた値で、規格の本文は見ていない）
LEVELS = [(20, "Overview", "動きの有無"), (40, "Outline", "輪郭と動く向き"), (80, "Discern", "人・車・動物の区別"), (125, "Perceive", "人の動き"), (250, "Characterize", "服装・歩き方"), (500, "Validate", "知っている人の確認"), (1500, "Scrutinize", "個人の特定")]
FACE = 160   # 顔の幅 [mm]（同じ解説の前提の値）


def optic(p):
    """部品の光学の定義。台帳（registry.json の optic）の既定に、場面の fov・res・pan・tilt・range を重ねる。"""
    o = dict(cl.REG.get(p["kind"], {}).get("optic") or {"pivot": [0, 0, 0], "lens": 0, "fov": [60, 40], "proj": "rect", "res": [1920, 1080], "tilt": 0})
    f = p.get("fov"); o["fov"] = [f["h"], f.get("v", f["h"])] if isinstance(f, dict) else list(f or o["fov"]); o["res"] = list(p.get("res") or o["res"]); o["pan"] = p.get("pan", o.get("pan", 0)); o["tilt"] = p.get("tilt", o.get("tilt", 0)); o["proj"] = p.get("proj", o.get("proj", "rect")); o["range"] = p.get("range")
    if p["kind"] == "cam_tripod": o["pivot"] = [0, p.get("h", 1400), 0]
    return o


def _axes(pan, tilt):   # 右（画面の左側 +x）・上・前
    a, t = math.radians(pan), math.radians(tilt); ca, sa, ct, st = math.cos(a), math.sin(a), math.cos(t), math.sin(t)
    return (ca, 0.0, -sa), (-st * sa, ct, -st * ca), (ct * sa, st, ct * ca)


def local_lens(p):
    o = optic(p); f = _axes(o["pan"], o["tilt"])[2]; return [o["pivot"][i] + f[i] * o["lens"] for i in range(3)]


def aim(e, E):
    """aim_at（id.点か座標）へ向ける pan・tilt [deg]（部品の中の角度）。"""
    T = cl.at(E, e["p"]["aim_at"]); P = cl.world(e, optic(e["p"])["pivot"]); x, z = cl.rot(T[0] - P[0], T[2] - P[2], -e["rot"])
    return math.degrees(math.atan2(x, z)), math.degrees(math.atan2(T[1] - P[1], math.hypot(x, z)))


def _cam(e, E):
    p = e["p"]
    if p["kind"] == "camera":   # 汎用のカメラ（視野の錐体）。look_at の点へ向く
        P = [e["x"], e["y"], e["z"]]; T = cl.at(E, p["look_at"]) if p.get("look_at") is not None and not isinstance(p.get("look_at"), dict) else [P[0], P[1], P[2] + 1000]
        d = [T[i] - P[i] for i in range(3)]; pan, tilt = math.degrees(math.atan2(d[0], d[2])), math.degrees(math.atan2(d[1], math.hypot(d[0], d[2]))); o = optic(p)
    else:
        if p.get("aim_at") is not None: a, t = aim(e, E); p = {**p, "pan": a, "tilt": t}
        o = optic(p); P = cl.world(e, local_lens(p)); pan, tilt = o["pan"] + e["rot"], o["tilt"]
    return {"id": p.get("id") or p["kind"], "ja": p.get("label_ja") or cl.REG.get(p["kind"], {}).get("ja", "カメラ"), "kind": p["kind"], "pos": P, "pan": pan, "tilt": tilt, "local": [o["pan"], o["tilt"]], "axes": _axes(pan, tilt), "fov": o["fov"], "proj": o["proj"], "res": o["res"], "range": o["range"]}


def is_cam(p): return bool(cl.REG.get(p["kind"], {}).get("optic")) or p["kind"] == "camera" and bool(p.get("fov"))


def cameras(scene, E=None):
    """場面のカメラの一覧 {id: 位置・向き・画角…}。id の無いカメラは kind と番号で呼ぶ。"""
    E = E or cl.resolve_plan(scene); out = {}
    for e in E:
        if is_cam(e["p"]): c = _cam(e, E); c["id"] = c["id"] if c["id"] not in out else f"{c['id']}{len(out) + 1}"; out[c["id"]] = c
    return out


def see(cam, pt):
    """点が画角に入るか。{"in", "depth"（光軸に沿う距離 mm）, "dist", "off"（光軸からの角度 deg）, "px_m"（画素密度 [px/m]）}"""
    d = [pt[i] - cam["pos"][i] for i in range(3)]; x, y, z = (sum(a[i] * d[i] for i in range(3)) for a in cam["axes"]); L = math.sqrt(x * x + y * y + z * z) or 1e-9; off = math.degrees(math.acos(max(-1, min(1, z / L)))); h, v = cam["fov"]
    if cam["proj"] == "fisheye": ok = off <= h / 2; dens = cam["res"][0] / math.radians(h) / (L / 1000)
    elif cam["proj"] == "pano": el = math.degrees(math.asin(max(-1, min(1, y / L)))); off = abs(el); ok = off <= v / 2; dens = cam["res"][0] / (2 * math.pi) / (math.hypot(x, z) / 1000 or 1e-9)
    else: ok = z > 1e-6 and abs(x) <= z * math.tan(math.radians(h / 2)) * (1 + 1e-9) and abs(y) <= z * math.tan(math.radians(v / 2)) * (1 + 1e-9); dens = cam["res"][0] / (2 * math.tan(math.radians(h / 2))) / (z / 1000) if z > 1e-6 else 0.0
    return {"in": ok and (cam["range"] is None or L <= cam["range"]), "depth": z, "dist": L, "off": off, "px_m": dens}


def margin(cam, pt):
    """画角の端までの余裕（0 が端、正が中）。平面図に画角の輪郭を等値線で描くための値。"""
    d = [pt[i] - cam["pos"][i] for i in range(3)]; x, y, z = (sum(a[i] * d[i] for i in range(3)) for a in cam["axes"]); L = math.sqrt(x * x + y * y + z * z) or 1e-9; h, v = cam["fov"]; far = 1e9 if cam["range"] is None else cam["range"] / L - 1
    if cam["proj"] == "fisheye": return min(far, h / 2 - math.degrees(math.acos(max(-1, min(1, z / L)))))
    if cam["proj"] == "pano": return min(far, v / 2 - abs(math.degrees(math.asin(max(-1, min(1, y / L))))))
    th, tv = math.tan(math.radians(h / 2)), math.tan(math.radians(v / 2)); return min(far, (z * th - abs(x)) / L, (z * tv - abs(y)) / L)


def project(cam, pt):
    """点の画像での位置 [px]（左上が 0, 0）。カメラの後ろは None。"""
    d = [pt[i] - cam["pos"][i] for i in range(3)]; x, y, z = (sum(a[i] * d[i] for i in range(3)) for a in cam["axes"]); W, H = cam["res"]
    if cam["proj"] == "fisheye":
        r = math.hypot(x, y); k = math.atan2(r, z) * W / math.radians(cam["fov"][0]); return (W / 2 - (x / r * k if r else 0), H / 2 - (y / r * k if r else 0))
    if cam["proj"] == "pano": return (W / 2 - math.degrees(math.atan2(x, z)) * W / 360, H / 2 - math.degrees(math.atan2(y, math.hypot(x, z))) * H / cam["fov"][1])
    if z <= 1e-6: return None
    fx, fy = W / (2 * math.tan(math.radians(cam["fov"][0] / 2))), H / (2 * math.tan(math.radians(cam["fov"][1] / 2))); return (W / 2 - fx * x / z, H / 2 - fy * y / z)


def hit(a, b, q):
    """線分 a→b が箱 q を横切るか（両端の 1 % は見ない）。"""
    (x0, z0), (x1, z1) = cl.rot(a[0] - q["x"], a[2] - q["z"], -q["rot"]), cl.rot(b[0] - q["x"], b[2] - q["z"], -q["rot"]); lo, hi = .01, .99
    for s, e, m, n in ((x0, x1, -q["w"] / 2, q["w"] / 2), (z0, z1, -q["d"] / 2, q["d"] / 2), (a[1], b[1], q["y0"], q["y1"])):
        d = e - s
        if abs(d) < 1e-9:
            if not m < s < n: return False
            continue
        u, v = sorted(((m - s) / d, (n - s) / d)); lo, hi = max(lo, u), min(hi, v)
        if lo >= hi: return False
    return True


def inside(pt, q):
    x, z = cl.rot(pt[0] - q["x"], pt[2] - q["z"], -q["rot"]); return abs(x) < q["w"] / 2 and abs(z) < q["d"] / 2 and q["y0"] <= pt[1] <= q["y1"]


def cover(scene, cams=None, *, plane=1100, step=100, area=None):
    """床から plane [mm] の水平の面を step [mm] の升に分け、升の中心が写るかを調べる。
    cells の字：数字＝写しているカメラの台数（9 まで）、x＝画角には入るが物に隠れる、0＝どの画角にも入らない、.＝物の中（数えない）。行は z（奥 → 手前）、列は x。
    px は升ごとのいちばん高い画素密度 [px/m]。frac は、物の中を除く升に対する割合。物は外形の箱で近似する（calc_layout.boxes）。"""
    E = cl.resolve_plan(scene); C = cameras(scene, E); C = [C[c] for c in (cams or C)]; B = cl.boxes(E); x0, x1, z0, z1 = area or cl.room(E); nx, nz = max(1, round((x1 - x0) / step)), max(1, round((z1 - z0) / step)); sx, sz = (x1 - x0) / nx, (z1 - z0) / nz; cells, px = [], []
    solid = [q for q in B if q["y0"] <= plane <= q["y1"]]
    for j in range(nz):
        row, pr = "", []
        for i in range(nx):
            P = [x0 + (i + .5) * sx, plane, z0 + (j + .5) * sz]; n, hid, best = 0, False, 0.0
            if any(inside(P, q) for q in solid): row += "."; pr.append(None); continue
            for c in C:
                s = see(c, P)
                if not s["in"]: continue
                if any(hit(c["pos"], P, q) for q in B): hid = True; continue
                n += 1; best = max(best, s["px_m"])
            row += str(min(n, 9)) if n else "x" if hid else "0"; pr.append(round(best, 1) if n else None)
        cells.append(row); px.append(pr)
    t = "".join(cells); m = len(t) - t.count(".") or 1; seen = sum(c in "123456789" for c in t)
    return {"x0": x0, "z0": z0, "sx": sx, "sz": sz, "plane": plane, "cells": cells, "px": px, "cams": [c["id"] for c in C], "frac": {"seen": seen / m, "hidden": t.count("x") / m, "outside": t.count("0") / m, "multi": sum(c in "23456789" for c in t) / m}}


def targets(scene, cam, points):
    """点の一覧 [(名前, [x, y, z])] ごとに、写るか・隠れるか・顔の幅に当たる画素数。自分の体の箱は、点から 260 mm 以内なら数えない。"""
    E = cl.resolve_plan(scene); c = cameras(scene, E)[cam] if isinstance(cam, str) else cam; B = cl.boxes(E); out = []
    for name, P in points:
        s = see(c, P); near = [q for q in B if math.dist((q["x"], q["z"]), (P[0], P[2])) > 260]
        by = next((q["of"] for q in near if hit(c["pos"], P, q)), None); out.append({"name": name, "pos": P, "state": "外" if not s["in"] else "隠れる" if by else "写る", "by": by, "face_px": s["px_m"] * FACE / 1000, **s})
    return out


def seats(scene, pid=None):
    """席が並ぶ部品の、座った人の目の位置 [(“1 行 2 列” の組, [x, y, z])]。"""
    E = cl.resolve_plan(scene); out = []
    for e in E:
        if e["kind"] in ("school_rows", "lecture_bench") and (pid is None or e["p"].get("id") == pid):
            for r, c, *_ in cl.rows_of(e["p"]): q = cl.point(e["p"], f"hip_r{r}c{c}"); out.append(((r, c), cl.world(e, [q[0], q[1] + cl.SEAT_EYE, q[2] - 54])))
    return out


def near_far(height, tilt, vfov, plane=0):
    """高さ height のカメラを tilt [deg]（下向きは負）に向けたとき、高さ plane の面が写り始める・終わる水平距離 [mm]。水平線より上まで入るときの終わりは None。真下より手前（カメラの後ろ側）は負。"""
    h = height - plane; lo, hi = tilt - vfov / 2, tilt + vfov / 2
    return h / math.tan(math.radians(-lo)) if -lo != 90 else 0.0, (h / math.tan(math.radians(-hi)) if hi < 0 else None)


def fov_of_lens(sensor, f): return 2 * math.degrees(math.atan(sensor / (2 * f)))           # 撮像素子の辺と焦点距離 [mm] → 画角 [deg]
def density(res_w, hfov, depth): return res_w / (2 * math.tan(math.radians(hfov / 2)) * depth / 1000)   # 画素密度 [px/m]、depth は光軸に沿う距離 [mm]
def depth_for(res_w, hfov, px_m): return 1000 * res_w / (2 * math.tan(math.radians(hfov / 2)) * px_m)   # その画素密度になる距離 [mm]
def level(px_m): return next((n for v, n, _ in reversed(LEVELS) if px_m >= v), None)


def prepare(scene):
    """3D のページ用：aim_at を pan・tilt に直し、cam_coverage に写る範囲の升を入れた場面を返す（元は変えない）。"""
    if not any(p["kind"].startswith("cam_") for p in scene.get("props", [])): return scene
    k = {"mm": 1, "cm": 10, "m": 1000}.get(scene.get("unit", "mm"), 1)
    if k != 1: raise ValueError("cam_* の部品を使う場面は unit を mm にする")
    E = cl.resolve_plan(scene); out = []
    for e in E:
        p = dict(e["p"])
        if p["kind"].startswith("cam_") and p.get("aim_at") is not None: a, t = aim(e, E); p.update(pan=round(a, 3), tilt=round(t, 3))
        if p["kind"] == "cam_coverage" and "cells" not in p:
            r = cover(scene, p.get("cams"), plane=p.get("plane", 1100), step=p.get("step", 100), area=p.get("area")); p.update({k: r[k] for k in ("x0", "z0", "sx", "sz", "plane", "cells")}, frac={k: round(v, 4) for k, v in r["frac"].items()})
        out.append(p)
    return {**scene, "props": out}
