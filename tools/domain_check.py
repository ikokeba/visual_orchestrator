"""室内・空調・卓上ロボットの計算と、部品の台帳を確かめる（標準ライブラリだけ。1 秒ほど）。
  python3 tools/domain_check.py
- PMV・PPD：ISO 7730 の検算の表の 12 行（pythermalcomfort 1.10.0 の試験に載る値、MIT）。許す差 PMV 0.01（表は 2 桁に丸めた値なので 0.005 を足す）、PPD 1 ポイント
- 順運動学・可操作度：OpenMANIPULATOR-X の URDF の寸法（Apache-2.0）で、DH 記法の別の計算と閉じた式に一致した値
- AP・RP、Wilson の信頼区間、減衰法の換気回数、CO2 の収支、湿り空気：手で計算できる値か、逆算で戻る値
- 台帳（kit/props3d/packs/registry.json）：名前の重なり、書き忘れ、3D の部品の中身との一致、色の表
"""
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]; KIT = ROOT / "visual-orchestrator/kit"; PK = KIT / "props3d/packs"
sys.path.insert(0, str(KIT / "dataplots"))
import calc_indoor as ci  # noqa: E402
import calc_robot as cr  # noqa: E402

bad = []; n = 0


def near(name, got, ref, tol):
    global n; n += 1
    if not abs(got - ref) <= tol: bad.append(f"{name}：{got:.5g}（基準 {ref:.5g}、許す差 {tol:g}）")


def ok(name, cond):
    global n; n += 1
    if not cond: bad.append(name)


ISO = [(22, 22, .1, 60, 1.2, .5, -.75, 17), (27, 27, .1, 60, 1.2, .5, .77, 17), (27, 27, .3, 60, 1.2, .5, .44, 9), (23.5, 25.5, .1, 60, 1.2, .5, -.01, 5),
       (23.5, 25.5, .3, 60, 1.2, .5, -.55, 11), (19, 19, .1, 40, 1.2, 1, -.60, 13), (23.5, 23.5, .3, 40, 1.2, 1, .12, 5), (23, 21, .1, 40, 1.2, 1, .05, 5),
       (23, 21, .3, 40, 1.2, 1, -.16, 6), (22, 22, .1, 60, 1.6, .5, .05, 5), (27, 27, .1, 60, 1.6, .5, 1.17, 34), (27, 27, .3, 60, 1.6, .5, .95, 24)]
for *a, pmv, ppd in ISO:
    p, q = ci.pmv_ppd(*a); near(f"PMV {a}", p, pmv, .015); near(f"PPD {a}", q, ppd, 1)
near("PPD(0)", ci.ppd_of(0), 5, 1e-9); near("PPD(0.5)", ci.ppd_of(.5), 10.2, .1)
near("DR 23 °C・0.05 m/s", ci.draught_rate(23, .05), 0, 1e-9); near("DR 23 °C・0.20 m/s・40 %", ci.draught_rate(23, .2, 40), (34 - 23) * .15 ** .62 * (.37 * .2 * 40 + 3.14), 1e-9)
near("作用温度", ci.operative_temperature(24, 28, .3), .6 * 24 + .4 * 28, 1e-9)
near("飽和水蒸気圧 20 °C", ci.p_sat(20), 2.339, .01); near("飽和水蒸気圧 30 °C", ci.p_sat(30), 4.247, .02)
x = ci.humidity_ratio(26, 50); near("相対湿度の逆算", ci.rel_humidity(26, x), 50, 1e-6); near("露点の逆算", ci.humidity_ratio(ci.dew_point(26, 50), 100), x, .01)
T = [i / 12 for i in range(37)]; C = ci.co2_course(T, 0, 150, 60, 420, 1400); r = ci.decay_ach(T, C, 420)
near("減衰法の換気回数", r["ach"], 2.5, 1e-9); near("減衰の初めの値", r["c0"], 1400, 1e-6); near("2 点の式", math.log((C[0] - 420) / (C[-1] - 420)) / 3, 2.5, 1e-9)
near("CO2 の定常値", ci.co2_course([0, 200], 4, 120, 60)[-1], 420 + 4 * .018 / 120 * 1e6, 1e-6)
near("t 分位点 df=10", ci.t_quantile(.975, 10), 2.228, .005); near("t 分位点 df=30", ci.t_quantile(.975, 30), 2.042, .002)
c = ci.calibration([10, 20, 30], [11, 19, 27]); near("NMBE", c["nmbe"], 5, 1e-9); near("CV(RMSE)", c["cvrmse"], 100 * math.sqrt(11 / 2) / 20, 1e-9)

OMX = {"joints": [dict(xyz=[12, 0, 17], axis=[0, 0, 1]), dict(xyz=[0, 0, 59.5], axis=[0, 1, 0]), dict(xyz=[24, 0, 128], axis=[0, 1, 0]), dict(xyz=[124, 0, 0], axis=[0, 1, 0])], "tcp": [126, 0, 0]}
for q, p, w in [((0, 0, 0, 0), (286, 0, 204.5), 9.8187e-3), ((90, 0, 0, 0), (12, 274, 204.5), 9.8187e-3), ((0, 30, -30, 90), (220.785, 0, 49.351), 7.9843e-3), ((30, -45, 30, 60), (129.2, 67.666, 126.978), 3.8049e-3)]:
    f = cr.fk(OMX, q)["pos"]
    for k in range(3): near(f"順運動学 {q} の {'xyz'[k]} [mm]", f[k], p[k], .001)
    near(f"可操作度 {q} [m³]", cr.manipulability(OMX, q) / 1e9, w, 1e-6)
a = cr.pose_accuracy([(.1, 0, 0), (-.1, 0, 0), (0, .2, 0), (0, -.2, 0)], (0, 0, 1)); near("RP [mm]", a["rp"], .3232, 1e-4); near("AP [mm]", a["ap"], 1, 1e-9)
for k, m, lo, hi in [(18, 20, .699, .972), (20, 20, .839, 1.0), (0, 20, 0, .161)]:
    w = cr.wilson(k, m); near(f"Wilson {k}/{m} 下", w[0], lo, .001); near(f"Wilson {k}/{m} 上", w[1], hi, .001)
t = [i / 1000 for i in range(6001)]; z, wn = .5, 5; wd = wn * math.sqrt(1 - z * z); y = [1 - math.exp(-z * wn * u) * (math.cos(wd * u) + z / math.sqrt(1 - z * z) * math.sin(wd * u)) for u in t]
near("2 次系の行き過ぎ量 [%]", cr.step_metrics(t, y, 1)["overshoot"], 100 * math.exp(-math.pi * z / math.sqrt(1 - z * z)), .01)
near("角度の折り返し", cr.angle_error(-175, 170), 15, 1e-9); near("視線の誤差", cr.gaze_error((1, 0, 0), (0, 0, 0), (1, 1, 0)), 45, 1e-9); ok("対人距離", [cr.distance_zone(v) for v in (.3, .8, 2, 5)] == ["密接距離", "個体距離", "社会距離", "公衆距離"])
for name in ("desk_arm", "scara4"):
    d = cr.load(name)
    for k, q in d["poses"].items(): ok(f"{name} の姿勢 {k} が可動範囲の中", len(q) == len(d["joints"]) and all(j["limit"][0] <= v <= j["limit"][1] for j, v in zip(d["joints"], q)))
    for k, q in d["poses"].items(): ok(f"{name} の姿勢 {k} の手先が机の面より上", cr.fk(d, q)["pos"][2] >= 0)

reg = json.loads((PK / "registry.json").read_text(encoding="utf-8")); kinds = [p["kind"] for p in reg["parts"]]
ok(f"台帳の名前の重なり：{sorted({k for k in kinds if kinds.count(k) > 1})}", len(kinds) == len(set(kinds)))
for f in PK.glob("*.js"):
    s = f.read_text(encoding="utf-8"); js = set(re.findall(r"^\s*C\.(\w+) = ", s, re.M)) | set(re.findall(r"C\.(\w+) = p =>", s)); led = {p["kind"] for p in reg["parts"] if p["pack"] == f.stem}
    ok(f"{f.name} にあって台帳に無い：{sorted(js - led)}", js <= led); ok(f"台帳にあって {f.name} に無い：{sorted(led - js)}", led <= js)
for p in reg["parts"]:
    ok(f"{p['kind']}：ja・group・cls・size・mount・plan がそろう", all(k in p for k in ("ja", "group", "cls", "size", "mount", "plan")) and len(p["size"]) == 3)
for k, st in json.loads((PK / "scales.json").read_text(encoding="utf-8")).items():
    if k.startswith("_"): continue
    st = st if isinstance(st, list) else st.get("stops", []); ok(f"色の表 {k}", len(st) >= 3 and all(re.match(r"^#[0-9a-f]{6}$", (c[1] if isinstance(c, list) else c)) for c in st))

print(f"確かめた項目 {n}、外れ {len(bad)}")
for b in bad: print("止める:", b)
sys.exit(bool(bad))
