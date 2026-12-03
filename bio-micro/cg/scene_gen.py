"""顔の皮膚の塊（模式）の場面データ。Blender と WebGL の両方がこの scene.json から形を作る。
単位 mm。x 右、y 奥、z 上（表面 z≈0、下が負）。
層の厚さと光の通り道は計算値（params.json と mc_face_*.npz）。血管と血球は見やすいように太く（倍率は EXAG）。"""
import numpy as np, json, os
rng = np.random.default_rng(11)
P = json.load(open(os.environ.get("PARAMS", "../scripts/params.json")))
EXAG = {"capillary": 2.2, "rbc": 3.0, "plexus": 1.5, "melanin": 2.0}
HX, HY, ZB = 1.35, 0.9, -2.0
# 乳頭（真皮が表皮へ突き出す所）の位置
pap = []
for iy, y in enumerate(np.linspace(-0.75, 0.75, 5)):
    for x in np.linspace(-1.2, 1.2, 8):
        pap.append([float(x + (0.15 if iy % 2 else 0) + rng.normal(0, .03)), float(y + rng.normal(0, .03))])
pap = [p for p in pap if abs(p[0]) < HX - .08]
def dej(x, y):  # 表皮と真皮の境目（乳頭で盛り上がる）
    z = -0.10 - 0.012 * np.sin(x * 9) * np.cos(y * 7)
    for px, py in pap: z = z + 0.045 * np.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * 0.045 ** 2))
    return z
def top(x, y):  # 表面（細かいしわ）
    return 0.006 * np.sin(x * 23 + y * 5) + 0.004 * np.sin(y * 31 - x * 3)
def grid(f, nx=90, ny=60):
    xs = np.linspace(-HX, HX, nx); ys = np.linspace(-HY, HY, ny); X, Y = np.meshgrid(xs, ys); return np.round(f(X, Y), 5).tolist()
layers = {"surface": grid(top), "dej": grid(dej), "pap_bot": -0.30, "ret_bot": -1.80, "bottom": ZB, "grid": [90, 60]}
# 浅い血管叢（z −0.38）と深い血管叢（z −1.62）：細動脈と細静脈が並んで走る
def wavy(y0, z0, amp, ph):
    xs = np.linspace(-HX, HX, 40); return [[float(x), float(y0 + amp * np.sin(x * 2.1 + ph)), float(z0 + .02 * np.sin(x * 3 + ph))] for x in xs]
vessels = []
for i, y0 in enumerate(np.linspace(-0.6, 0.6, 3)):
    vessels.append({"kind": "art", "r": 0.012 * EXAG["plexus"], "pts": wavy(y0 - .05, -0.38, .04, i)})
    vessels.append({"kind": "vein", "r": 0.018 * EXAG["plexus"], "pts": wavy(y0 + .05, -0.40, .04, i + .6)})
for i, y0 in enumerate([-0.45, 0.45]):
    vessels.append({"kind": "art", "r": 0.03 * EXAG["plexus"], "pts": wavy(y0 - .08, -1.62, .06, i * 2)})
    vessels.append({"kind": "vein", "r": 0.042 * EXAG["plexus"], "pts": wavy(y0 + .09, -1.64, .06, i * 2 + .5)})
# 深い叢と浅い叢をつなぐ縦の血管
for x, y, k in [(-0.9, -0.5, "art"), (0.2, -0.4, "vein"), (0.95, 0.45, "art"), (-0.3, 0.5, "vein")]:
    zz = np.linspace(-1.62, -0.38, 16)
    vessels.append({"kind": k, "r": 0.016 * EXAG["plexus"], "pts": [[float(x + .05 * np.sin(z * 4)), float(y), float(z)] for z in zz]})
# 毛細血管のループ：浅い叢の細動脈から乳頭へ上がり、折り返して細静脈へ
caps = []
for px, py in pap:
    zt = float(dej(np.array(px), np.array(py))) - 0.025; ang = rng.uniform(0, np.pi); u = np.array([np.cos(ang), np.sin(ang)]) * 0.018
    t = np.linspace(0, 1, 26); pts = []
    for s in t:
        if s < .45: f = s / .45; c = np.array([px, py]) - u + np.array([0, 0]) ; z = -0.38 + (zt + .01 + 0.38) * f
        elif s < .55: th = (s - .45) / .1 * np.pi; c = np.array([px, py]) - u * np.cos(th); z = zt + .01 + 0.012 * np.sin(th)
        else: f = (s - .55) / .45; c = np.array([px, py]) + u; z = zt + .01 - (zt + .01 + 0.40) * f
        pts.append([float(c[0]), float(c[1]), float(z)])
    caps.append({"r": 0.004 * EXAG["capillary"], "pts": pts})
# メラニンの粒（表皮の下のほう）
mel = []
for _ in range(500):
    x, y = rng.uniform(-HX + .02, HX - .02), rng.uniform(-HY + .02, HY - .02); z = float(dej(np.array(x), np.array(y))) + rng.uniform(.005, .03)
    mel.append([round(x, 4), round(y, 4), round(z, 4)])
# 膠原線維（網状層、横に波打つ）
fib = []
for _ in range(36):
    z0 = rng.uniform(-1.5, -0.5); y0 = rng.uniform(-HY + .1, HY - .1); ph = rng.uniform(0, 6); xs = np.linspace(-HX, HX, 30)
    fib.append([[float(x), float(y0 + .05 * np.sin(x * 4 + ph)), float(z0 + .03 * np.sin(x * 6 + ph))] for x in xs])
# 脂肪の小葉（塊の底）
fat = [[float(x), float(y), float(ZB + .02 + rng.uniform(0, .05)), float(rng.uniform(.12, .18))] for x in np.linspace(-1.15, 1.15, 7) for y in np.linspace(-0.65, 0.65, 4)]
# 光の通り道（計算した光子）：色ごとに、届く深さが平均に近い道を選ぶ
photons = []; entries = {"B": (-0.75, -0.35), "G": (0.0, -0.1), "R": (0.75, 0.15)}; wlpick = {"B": 470, "G": 530, "R": 620}
meanD = {"B": 0.20, "G": 0.31, "R": 0.65}
for c, wl in wlpick.items():
    f = np.load(f"mc_face_{wl}.npz"); trs = [f[k] for k in f.files if k.startswith("tr")]
    trs = [t for t in trs if len(t) > 5 and np.sum(np.linalg.norm(np.diff(t, axis=0), axis=1)) < 14]
    trs.sort(key=lambda t: abs(t[:, 2].max() - meanD[c])); ex, ey = entries[c]
    for k, t in enumerate(trs[:7]):
        ox, oy = ex + rng.normal(0, .12), ey + rng.normal(0, .15)
        pts = [[float(ox + p[0]), float(oy + p[1]), float(-p[2])] for p in t]
        pts = [[min(max(p[0], -HX + .01), HX - .01), min(max(p[1], -HY + .01), HY - .01), max(p[2], ZB + .01)] for p in pts]
        photons.append({"c": c, "wl": wl, "pts": pts})
light = [-1.6, -2.2, 2.4]; camera_pt = [1.9, -2.6, 1.9]
json.dump({"exag": EXAG, "box": [HX, HY, ZB], "layers": layers, "vessels": vessels, "caps": caps, "melanin": mel, "fibers": fib, "fat": fat,
           "photons": photons, "light": light, "cam": camera_pt}, open("scene.json", "w"))
print(len(vessels), "vessels", len(caps), "caps", len(photons), "photons")
