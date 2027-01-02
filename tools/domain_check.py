"""室内・空調・卓上ロボットの計算と、部品の台帳を確かめる（標準ライブラリだけ。1 秒ほど）。
  python3 tools/domain_check.py
- PMV・PPD：ISO 7730 の検算の表の 12 行（pythermalcomfort 1.10.0 の試験に載る値、MIT）。許す差 PMV 0.01（表は 2 桁に丸めた値なので 0.005 を足す）、PPD 1 ポイント
- 順運動学・可操作度：OpenMANIPULATOR-X の URDF の寸法（Apache-2.0）で、DH 記法の別の計算と閉じた式に一致した値
- AP・RP、Wilson の信頼区間、減衰法の換気回数、CO2 の収支、湿り空気：手で計算できる値か、逆算で戻る値
- カメラ：画像での位置は OpenCV 4 の projectPoints・fisheye.projectPoints（等距離射影）の答え、写る範囲・隠れる長さ・画素密度は手で解ける値
- 台帳（kit/props3d/packs/registry.json）：名前の重なり、書き忘れ、3D の部品の中身との一致、色の表
"""
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]; KIT = ROOT / "visual-orchestrator/kit"; PK = KIT / "props3d/packs"
sys.path.insert(0, str(KIT / "dataplots"))
import calc_camera as cc  # noqa: E402
import calc_indoor as ci  # noqa: E402
import calc_layout as cl  # noqa: E402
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

def cam(pos, pan, tilt, fov, res, proj="rect", rng=None): return {"id": "c", "pos": pos, "pan": pan, "tilt": tilt, "axes": cc._axes(pan, tilt), "fov": fov, "res": res, "proj": proj, "range": rng}


for c, pt, px in [(cam((0, 1200, 0), 0, 0, (70, 43), (1920, 1080)), (200, 1100, 900), (655.328, 692.319)), (cam((-2600, 2500, -4500), 22, -18, (85, 46), (3840, 2160)), (1000, 1150, 1500), (1593.224, 769.938)), (cam((3700, 2640, -2600), -38, -35, (90, 54), (1920, 1080)), (1500, 0, 1500), (815.992, 445.998)),
                  (cam((0, 2656, 0), 0, -90, (180, 180), (2880, 2880), "fisheye"), (1500, 1100, 700), (761.870, 1123.539)), (cam((-1900, 2656, 300), 0, -90, (180, 180), (2880, 2880), "fisheye"), (-4000, 0, 2500), (1979.893, 874.397))]:
    for k in range(2): near(f"画像での位置（{c['proj']}、pan {c['pan']}・tilt {c['tilt']}）の{'横縦'[k]} [px]", cc.project(c, pt)[k], px[k], .002)
near("焦点距離から画角 [deg]", cc.fov_of_lens(36, 18), 90, 1e-9); near("画素密度 [px/m]", cc.density(1920, 90, 2000), 480, 1e-9); near("画素密度から距離 [mm]", cc.depth_for(1920, 90, 480), 2000, 1e-9)
a, b = cc.near_far(2500, -45, 30, 0); near("写り始め [mm]", a, 2500 * math.tan(math.radians(30)), 1e-6); near("写り終わり [mm]", b, 2500 * math.tan(math.radians(60)), 1e-6); ok("水平線より上まで入るとき", cc.near_far(2500, -10, 46)[1] is None)
ok("画素密度の段", [cc.level(v) for v in (10, 20, 130, 2000)] == [None, "Overview", "Perceive", "Scrutinize"])
ROOM = {"id": "r", "kind": "office_room", "size": [8000, 8000], "h": 2700}; DOWN = {"id": "c", "kind": "cam_dome", "pos": [0, 2784, 0], "tilt": -90, "fov": {"h": 90, "v": 60}}   # レンズの高さ 2784 − 58 − 26 = 2700 mm
E = cl.resolve_plan({"props": [ROOM, DOWN]}); near("真下を向くカメラのレンズの高さ [mm]", cc.cameras({"props": [ROOM, DOWN]})["c"]["pos"][1], 2700, 1e-6)
r = cc.cover({"props": [ROOM, DOWN]}, plane=700, step=50); near("真下を向くカメラの写る面積 [m²]（4.0 × 2.309）", r["frac"]["seen"] * 64, 4 * 4 * math.tan(math.radians(30)), .25)
r = cc.cover({"props": [ROOM, {**DOWN, "kind": "cam_fisheye", "pos": [0, 2744, 0], "fov": {"h": 90}}]}, plane=700, step=50); near("魚眼の写る面積 [m²]（半径 2 m の円）", r["frac"]["seen"] * 64, math.pi * 4, .25)
B = [ROOM, {"id": "c", "kind": "cam_lens", "pos": [0, 2000, -3000], "fov": {"h": 120, "v": 120}}, {"id": "b", "kind": "cabinet", "size": [1000, 1000, 400], "pos": [0, 0, 0]}]   # 高さ 1000 の箱の上の縁をかすめる線は、床で箱の奥の縁から 3200 mm 先に落ちる
c = cc.cameras({"props": B})["c"]; q = cl.boxes(cl.resolve_plan({"props": B})); ok("箱の影の長さ", cc.hit(c["pos"], (0, 0, 3350), q[0]) and not cc.hit(c["pos"], (0, 0, 3450), q[0]))
ok("透明な板は隠さない", not cl.boxes(cl.resolve_plan({"props": [{"kind": "partition", "glass": True}]})))
S = {"props": [{"id": "d", "kind": "desk_sit_stand"}, {"id": "u", "kind": "person", "pose": "desk", "pos": [300, 465, 900], "rot": [0, 180, 0]}, {"id": "m", "kind": "monitor", "at": "d.top"}, {"id": "w", "kind": "cam_webcam", "at": "m.top", "aim_at": "u.eye"}]}
c = cc.cameras(S)["w"]; t = cc.see(c, cl.at(cl.resolve_plan(S), "u.eye")); near("aim_at の点が光軸に乗る [deg]", t["off"], 0, 1e-4); p = cc.prepare(S)["props"][3]; near("prepare の pan", p["pan"], c["local"][0], .001)
C = json.loads((KIT / "scene3d/examples/classroom.json").read_text(encoding="utf-8")); s = cc.seats(C); ok("教室の席の数と 1 行 1 列の位置（前の左）", len(s) == 36 and s[0][0] == (1, 1) and s[0][1][0] < 0 and s[0][1][2] < 0)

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
