"""卓上ロボットの計算（標準ライブラリだけ）。図は robot.py、確かめの値は tools/domain_check.py。

  import calc_robot as cr
  d = cr.load("desk_arm")                       # kit/props3d/packs/robots/desk_arm.json（3D の部品と同じ定義）
  T = cr.fk(d, [18, 40, -12, 62, 0])["tcp"]      # 手先の同次変換。位置 mm
  cr.wilson(18, 20)                             # 成功率の 95 % 信頼区間 → (0.699, 0.972)

座標は URDF と同じ（x 前・y 左・z 上）。長さ mm、角度 deg。
"""
from __future__ import annotations

import json
import math
from pathlib import Path
from statistics import NormalDist

PACKS = Path(__file__).resolve().parents[1] / "props3d" / "packs"
if not (PACKS / "registry.json").exists() and (PACKS / "_bundle.tar.gz").exists():   # claude.ai の zip では 1 つに束ねてある（ファイルの数の上限）。初めて使うときに開く
    import tarfile
    with tarfile.open(PACKS / "_bundle.tar.gz") as _t: _t.extractall(PACKS, filter="data")
ROBOTS = PACKS / "robots"
HALL = [("密接距離", 0, .45), ("個体距離", .45, 1.2), ("社会距離", 1.2, 3.6), ("公衆距離", 3.6, None)]   # Hall の対人距離 [m]


def load(name):
    """ロボットの定義を読む。名前（desk_arm・scara4）か、自分の JSON のパス。"""
    p = Path(name); p = p if p.suffix == ".json" else ROBOTS / f"{name}.json"
    return json.loads(p.read_text(encoding="utf-8"))


# ── 運動学 ────────────────────────────────────────────

def _mul(a, b): return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
def _tr(v): return [[1, 0, 0, v[0]], [0, 1, 0, v[1]], [0, 0, 1, v[2]], [0, 0, 0, 1]]


def _rot(ax, a):
    n = math.sqrt(sum(x * x for x in ax)); x, y, z = (v / n for v in ax); c, s = math.cos(a), math.sin(a); C = 1 - c
    return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s, 0], [y * x * C + z * s, c + y * y * C, y * z * C - x * s, 0],
            [z * x * C - y * s, z * y * C + x * s, c + z * z * C, 0], [0, 0, 0, 1]]


def fk(d, q):
    """順運動学 T = Π Trans(xyz_i)·Rot(axis_i, q_i)·Trans(tcp)。q は関節の値（回転 deg、直動 mm）。
    戻り値 {"joints": [各関節の 4×4], "tcp": 4×4, "pos": [x, y, z]}。"""
    T = _tr([0, 0, 0]); js = []
    for j, v in zip(d["joints"], q):
        T = _mul(T, _tr(j["xyz"]))
        T = _mul(T, _tr([a * v for a in j["axis"]]) if j.get("type") == "prismatic" else _rot(j["axis"], math.radians(v)))
        js.append(T)
    T = _mul(T, _tr(d["tcp"]))
    return {"joints": js, "tcp": T, "pos": [T[0][3], T[1][3], T[2][3]]}


def jacobian(d, q):
    """並進の幾何ヤコビアン J_v（3×n。回転の関節は mm/rad、直動は無次元）。"""
    f = fk(d, q); p = f["pos"]; cols = []
    for j, T in zip(d["joints"], f["joints"]):
        a = j["axis"]; n = math.sqrt(sum(x * x for x in a)); z = [sum(T[i][k] * a[k] / n for k in range(3)) for i in range(3)]
        if j.get("type") == "prismatic": cols.append(z); continue
        r = [p[i] - T[i][3] for i in range(3)]; cols.append([z[1] * r[2] - z[2] * r[1], z[2] * r[0] - z[0] * r[2], z[0] * r[1] - z[1] * r[0]])
    return [[c[i] for c in cols] for i in range(3)]


def manipulability(d, q) -> float:
    """可操作度 w = √det(J_v·J_vᵀ)（Yoshikawa）。並進だけ。単位は mm³（回転の関節だけの腕）。0 に近いほど特異姿勢に近い。"""
    J = jacobian(d, q); M = [[sum(a * b for a, b in zip(J[i], J[k])) for k in range(3)] for i in range(3)]
    det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
    return math.sqrt(max(0.0, det))


def workspace_rz(d, steps=24):
    """旋回を除く関節を格子で動かし、手先の (r, z, 可操作度) の列を返す（r は旋回の軸からの水平距離 mm）。関節の干渉は見ない。"""
    js = d["joints"]; x0, y0 = js[0]["xyz"][:2]; idx = [i for i in range(1, len(js)) if not _roll(d, i)]; out = []; q = [0.0] * len(js)
    def rec(k):
        if k == len(idx):
            p = fk(d, q)["pos"]; out.append((math.hypot(p[0] - x0, p[1] - y0), p[2], manipulability(d, q))); return
        a, b = js[idx[k]]["limit"]
        for s in range(steps + 1): q[idx[k]] = a + (b - a) * s / steps; rec(k + 1)
    rec(0); return out


def _roll(d, i):
    """手先の位置を変えない関節（手首の回転）か。"""
    q = [0.0] * len(d["joints"]); a = fk(d, q)["pos"]; q[i] = 37.0; b = fk(d, q)["pos"]
    return math.dist(a, b) < 1e-6


# ── 位置決めの指標 ────────────────────────────────────────

def pose_accuracy(points, command):
    """位置の正確さ AP = |重心 − 指令| と、繰返し精度 RP = l̄ + 3·S_l [mm]（ISO 9283 の形。l_j は重心からの距離、S_l は n − 1 で割る標準偏差）。
    同じ指令の位置に繰り返し向かった実測の点に使う（ISO 9283 は 30 回）。違う位置の点をまとめて使わない。"""
    n = len(points); g = [sum(p[i] for p in points) / n for i in range(3)]; l = [math.dist(p, g) for p in points]; m = sum(l) / n
    s = math.sqrt(sum((x - m) ** 2 for x in l) / (n - 1)) if n > 1 else 0.0
    return {"ap": math.dist(g, command), "rp": m + 3 * s, "l_mean": m, "s_l": s, "n": n, "centre": g}


def tracking(cmd, act):
    """追従誤差 e = 実際 − 指令：RMSE・MAE・最大の絶対値（単位は入力と同じ）。"""
    e = [a - c for a, c in zip(act, cmd)]; n = len(e)
    return {"rmse": math.sqrt(sum(x * x for x in e) / n), "mae": sum(map(abs, e)) / n, "max": max(map(abs, e)), "n": n}


def delay_by_xcorr(cmd, act, dt, max_lag=1.0):
    """指令に対する応答の遅れ [s]：速度（差分）の相互相関が最大になるずれ。分解能は dt。"""
    dc = [b - a for a, b in zip(cmd, cmd[1:])]; da = [b - a for a, b in zip(act, act[1:])]; best = (-1e99, 0)
    for k in range(int(max_lag / dt) + 1):
        n = len(dc) - k
        if n < 8: break
        best = max(best, (sum(dc[i] * da[i + k] for i in range(n)) / n, -k))
    return -best[1] * dt


def step_metrics(t, y, target, y0=None, band=.02):
    """ステップ応答：立ち上がり時間（10→90 %）[s]、整定時間（最後の値の ±2 % に入り続けるまで）[s]、行き過ぎ量 [%]、定常偏差。
    最後の値は終わりの 10 % の平均。行き過ぎ量 = 100·(最大 − 最後の値)/(最後の値 − 初めの値)。"""
    y0 = y[0] if y0 is None else y0; k = max(1, len(y) // 10); yf = sum(y[-k:]) / k; A = yf - y0
    if abs(A) < 1e-12: raise ValueError("変化が無い応答には使えない")
    u = [(v - y0) / A for v in y]
    def cross(l):
        for i in range(1, len(u)):
            if u[i - 1] < l <= u[i]: return t[i - 1] + (t[i] - t[i - 1]) * (l - u[i - 1]) / (u[i] - u[i - 1])
        return float("nan")
    last = max([i for i, v in enumerate(u) if abs(v - 1) > band], default=-1)
    return {"rise": cross(.9) - cross(.1), "settle": (t[min(last + 1, len(t) - 1)] - t[0]), "overshoot": max(0.0, 100 * (max(u) - 1)), "offset": yf - target, "final": yf}


# ── 人との対話の指標 ───────────────────────────────────────

def wilson(k, n, level=.95):
    """割合 k/n の Wilson の信頼区間（下, 上）。0 % や 100 % でも幅が 0 にならない。"""
    z = NormalDist().inv_cdf(.5 + level / 2); p = k / n; d = 1 + z * z / n; m = (p + z * z / 2 / n) / d
    h = z / d * math.sqrt(p * (1 - p) / n + z * z / 4 / n / n)
    return max(0.0, m - h), min(1.0, m + h)


def angle_error(est, true) -> float:
    """向きの誤差 [deg]（−180〜180 に折り返す）。音源の到来方向（DOA）の推定に使う。"""
    return (est - true + 180) % 360 - 180


def gaze_error(gaze, eye, target) -> float:
    """視線の誤差 [deg] = arccos(u_gaze · u_target)。gaze は向きのベクトル、eye・target は位置。"""
    t = [b - a for a, b in zip(eye, target)]; c = sum(a * b for a, b in zip(gaze, t)) / (math.hypot(*gaze) * math.hypot(*t))
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


def distance_zone(m) -> str:
    """距離 [m] の区分（Hall の対人距離）。"""
    return next(n for n, a, b in HALL if b is None or m < b)
