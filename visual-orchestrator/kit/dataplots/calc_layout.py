"""部屋の定義（scene3d の JSON）を、部品の位置・向き・外形・点に解く（標準ライブラリだけ）。
平面図（indoor.py）・カメラの写る範囲（calc_camera.py）・3D のページ（scene3d/build_page.py）が、同じ答えを使う。

  import calc_layout as cl
  E = cl.resolve_plan(json.load(open("office_floor.json")))   # [{kind, x, y, z, rot, w, d, sym, mount, p}…]（mm・deg）
  cl.at(E, "desk.top")                                        # 部品の点の世界座標 [x, y, z]
  cl.boxes(E)                                                 # 視線をさえぎる物の箱（外形の近似）

座標は scene3d と同じ（x 右、y 上、z 手前）。rot は y 軸まわりだけを見る。3D の部品の点と 1 mm で合うことを tools/packs_check.mjs が確かめる。
"""
from __future__ import annotations

import json
import math
import re

from calc_robot import PACKS

SEAT_EYE = 690   # 座った人の、股関節から目までの高さ [mm]（anatomy-bio の desk の姿勢）
PERSON = {"desk": {"hip": (0, 0, 0), "eye": (0, 688, -54), "head": (0, 638, -163), "chest": (0, 356, -157)},
          "stand": {"feet": (0, 0, 0), "hip": (0, 805, 79), "eye": (0, 1498, 208), "head": (0, 1467, 92), "chest": (0, 1190, 29)},
          "rest": {"feet": (0, 0, 0), "hip": (0, 805, 79), "eye": (0, 1526, 175), "head": (0, 1471, 68), "chest": (0, 1190, 29)}}


def registry():
    r = json.loads((PACKS / "registry.json").read_text(encoding="utf-8")); return {p["kind"]: p for p in r["base"] + r["parts"]}


REG = registry()


def rot(x, z, deg):
    a = math.radians(deg); return x * math.cos(a) + z * math.sin(a), -x * math.sin(a) + z * math.cos(a)


def size_of(p):
    """部品の大きさ [幅, 高さ, 奥行]（mm）。size が無ければ台帳の既定。"""
    d = REG.get(p["kind"], {}).get("size", [300, 300, 300]); s = p.get("size")
    return list(s) if isinstance(s, list) and len(s) == 3 else list(d)


def rows_of(p):
    """席が並ぶ部品（school_rows・lecture_bench）の席。[(行, 列, x, z, 床の高さ)]。1 行目がいちばん前（+z）、1 列目は前を向いた人の左。"""
    if p["kind"] == "school_rows":
        R, C = p.get("rows", 6), p.get("cols", 6); a, b = p.get("pitch", [1150, 1000])
        return [(r + 1, c + 1, ((C - 1) / 2 - c) * a, ((R - 1) / 2 - r) * b, 0) for r in range(R) for c in range(C)]
    R, n, b, up = p.get("rows", 1), p.get("n", 3), p.get("pitch", 950), p.get("rise", 0); w = size_of(p)[0] / n
    return [(r + 1, c + 1, ((n - 1) / 2 - c) * w, ((R - 1) / 2 - r) * b, r * up) for r in range(R) for c in range(n)]


def footprint(p, reg=None):
    """外形（幅, 奥行 mm）。size の並びは部品ごとの約束に合わせる。"""
    k = p["kind"]; s = p.get("size"); d = (reg or REG).get(k, {}).get("size", [300, 300, 300]); c = p.get("scale", 1) if isinstance(p.get("scale", 1), (int, float)) else 1
    if k == "desk_bench": w, _, dd = s or [1200, 720, 1400]; return w * p.get("n", 2), dd
    if k == "partition" and s: return s[0], s[2] if len(s) > 2 else 60
    if k == "office_room": s = s or [7200, 5400]; return s[0], s[1]
    if k == "school_rows": a, b = p.get("pitch", [1150, 1000]); return (p.get("cols", 6) - 1) * a + size_of(p)[0], (p.get("rows", 6) - 1) * b + 950
    if k == "lecture_bench": return size_of(p)[0], (p.get("rows", 1) - 1) * p.get("pitch", 950) + 900
    if s and len(s) == 3: return s[0], s[2]
    return d[0] * (1 if c > 1 else c), d[2] * (1 if c > 1 else c)


def _term(a, W, H, D):
    """台帳の点の式：数か、"h"・"h/2"・"w/2"・"d/4" に ±mm を足した形（例 "-w/2+340"）。"""
    if not isinstance(a, str): return a
    m = re.fullmatch(r"(-?)([whd])(?:/(\d+))?([+-]\d+)?", a); v = {"w": W, "h": H, "d": D}[m[2]] / int(m[3] or 1); return (-v if m[1] else v) + int(m[4] or 0)


def point(p, name):
    """部品の中の点 [x, y, z]（mm）。無い名前は None。"""
    k = p["kind"]; W, H, D = size_of(p); k0 = name.split("_")[0]
    if k == "person": q = PERSON.get(p.get("pose", "rest"), {}).get(name); return list(q) if q else None
    if k == "desk_bench" and "_" in name:
        w, h, d = p.get("size", [1200, 720, 1400]); n = p.get("n", 2); t, s = name.split("_"); i = int(s[1:]) - 1; sg = 1 if s[0] == "a" else -1
        return [-w * n / 2 + w * (i + .5), h if t == "top" else 0, sg * (d / 2 + 350 if t == "seat" else d / 4)]
    if k in ("school_rows", "lecture_bench") and k0 in ("hip", "top") and "_r" in name:
        r, c = name.split("_r")[1].split("c"); h = p.get("chair_h", 420)
        for a, b, x, z, y in rows_of(p):
            if (a, b) == (int(r), int(c)): return [x, y + (h + 25 if k0 == "hip" else H), z - (430 if k0 == "hip" else 0)]
        return None
    o = REG.get(k, {}).get("optic")
    if o and name == "lens":
        from calc_camera import local_lens
        return local_lens(p)
    q = REG.get(k, {}).get("points", {}).get(name)
    if q:
        if k == "office_room": H = p.get("h", 2700)
        if k == "desk_sit_stand": H = p.get("h", H)
        return [_term(a, W, H, D) for a in q]
    if name == "hip": return [0, 465, -60 if k == "chair_meeting" else -30]
    return None


def resolve_plan(scene):
    """場面の JSON の部品を、位置（x, y, z [mm]）・向き [deg]・外形・平面図の記号にする。"""
    done = {}; out = []
    for p in scene["props"]:
        x, y, z = p.get("pos") or [0, 0, 0]; r = (p.get("rot") or [0, 0, 0]); r = r[1] if isinstance(r, list) else r
        if isinstance(p.get("at"), str):
            par, _, pt = p["at"].partition("."); q = done.get(par)
            if q: x, y, z = world(q, (point(q["p"], pt) or (0, 0, 0)) if pt else (0, 0, 0))
        o = p.get("offset") or [0, 0, 0]; x += o[0]; y += o[1]; z += o[2]
        w, d = footprint(p); g = REG.get(p["kind"], {})
        e = {"p": p, "kind": p["kind"], "x": x, "y": y, "z": z, "rot": r, "w": w, "d": d, "sym": g.get("plan", "none"), "mount": g.get("mount", "floor")}
        out.append(e)
        if p.get("id"): done[p["id"]] = e
    return out


def world(e, q):
    """部品 e の中の点 q（mm）を、部屋の座標にする。"""
    k = e["p"].get("scale", 1); k = k if isinstance(k, (int, float)) else 1; a, b = rot(q[0] * k, q[2] * k, e["rot"]); return [e["x"] + a, e["y"] + q[1] * k, e["z"] + b]


def at(E, name):
    """ "id.点" か "id" か [x, y, z] を、部屋の座標にする。"""
    if isinstance(name, (list, tuple)): return list(name)
    i, _, pt = str(name).partition("."); e = next((e for e in E if e["p"].get("id") == i), None)
    if e is None: raise KeyError(f"「{name}」という id の部品が無い")
    q = point(e["p"], pt) if pt else (0, 0, 0)
    if q is None: raise KeyError(f"部品「{i}」（{e['kind']}）に点「{pt}」が無いか、平面図側の計算がまだ知らない点")
    return world(e, q)


def room(E):
    """部屋の内側 [x0, x1, z0, z1]（mm）。部屋の部品が無ければ、置いた物の範囲。"""
    R = [e for e in E if e["sym"] == "room"] or [e for e in E if e["sym"] not in ("none", "arrow")]
    return [min(e["x"] - e["w"] / 2 for e in R), max(e["x"] + e["w"] / 2 for e in R), min(e["z"] - e["d"] / 2 for e in R), max(e["z"] + e["d"] / 2 for e in R)]


def _solid(p):
    """視線をさえぎる箱（部品の中の座標）：[x, z の中心, 幅, 奥行, 下, 上]。外形の箱で近い形にする。透明な物は入れない。"""
    k = p["kind"]; W, H, D = size_of(p); w, d = footprint(p); g = REG.get(k, {}).get("plan", "none")
    chair = lambda x, z, s, h, w=420: [[x, z, w, 420, s - 40, s], [x, z - 200, w, 40, s + 120, h]]
    if k == "person": return [[0, -150, 420, 240, 0 if p.get("pose") in ("stand", "rest", "T") else -465, 600], [0, -110, 170, 210, 600, 800]] if p.get("pose") not in ("stand", "rest", "T") else [[0, 40, 440, 260, 0, 1380], [0, 90, 170, 210, 1380, 1640]]
    if k == "partition": return [] if p.get("glass") else [[0, 0, w, d, 0, H]]
    if k == "monitor": return [[0, 0, 540, 40, 150, 470]]
    if k == "whiteboard": return [[0, 0, W, 40, H * .47, H]]
    if k in ("display_stand", "interactive_board"): h = W * 9 / 16 + 60; return [[0, 0, W, 80, H - h, H]]
    if k == "desk_bench": return [[0, 0, w, d, H - 40, H]] + ([] if p.get("screen") is False else [[0, 0, w, 24, H, H + 340]])
    if k == "counter_service": return [[0, 0, W, D, 0, H]]
    if k == "booth_facing": return [[s * (W / 2 - 60), 0, 120, D, 0, H] for s in (-1, 1)] + [[0, 0, W - 1100, D - 100, 690, 720]]
    if k in ("school_rows", "lecture_bench"):
        out = []; s = p.get("chair_h", 420)
        for _, _, x, z, y in rows_of(p):
            dw = W if k == "school_rows" else W / p.get("n", 3); out += [[x, z, dw, D, y + H - 130, y + H]] + [[a, b, c, e, y + f, y + g2] for a, b, c, e, f, g2 in chair(x, z - 400, s, s + 340, 360)]
            if p.get("occupied"): out += [[x, z - 580, 400, 230, y, y + s + 620], [x, z - 540, 165, 210, y + s + 620, y + s + 820]]
        return out
    if g in ("desk", "table", "round"): return [[0, 0, w, d, H - 40, H]]
    if g == "chair": return chair(0, 0, 445, H, min(w, 480))
    return [[0, 0, w, d, 0, H]]


def boxes(E, skip=()):
    """視線をさえぎる箱の一覧。{"x","z","rot"（中心と向き）,"w","d","y0","y1","of"}（mm）。天井・壁に付く物、ガラス、気流や分布の面、カメラは入れない。"""
    out = []
    for e in E:
        p = e["p"]; k = e["kind"]
        if k.startswith("cam") or p.get("id") in skip or e["sym"] in ("room", "none", "arrow", "duct") or REG.get(k, {}).get("mount") in ("ceiling", "plenum", "wall", "free") or p.get("blocks") is False or k not in REG: continue
        for x, z, w, d, y0, y1 in _solid(p):
            a, b = rot(x, z, e["rot"]); out.append({"x": e["x"] + a, "z": e["z"] + b, "rot": e["rot"], "w": w, "d": d, "y0": e["y"] + y0, "y1": e["y"] + y1, "of": p.get("id") or k})
    return out
