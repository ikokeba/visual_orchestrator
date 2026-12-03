"""anatomy-bio：姿勢をつけた人体を正面から投影し、図版・論文・特許の型で SVG と PDF に書き出す。

使い方：python3 export_fig.py <型> <姿勢> <出力の名前>
  型   plate（図版、日本語の名札、彩色） / paper（論文、IEEE 両段 7.16 in、英語の名札） / patent（特許、A4 縦、黒の線画と符号）
  姿勢 T / rest / seat（pose_test.py が書いた posed_<姿勢>.npz を読む）
  向き（省略可、度）：体を z 軸まわりに回してから正面に投影する。運転席は 90 で真横（顔が右）
座標：Blender（m、z 上、-y が前）。正面から見るので、画面の x = x、画面の y = -z。
"""
import sys, json, numpy as np, trimesh, cairosvg
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union

KIND, POSE, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
AZ = np.radians(float(sys.argv[4])) if len(sys.argv) > 4 else 0.0
RZ = np.array([[np.cos(AZ), -np.sin(AZ), 0], [np.sin(AZ), np.cos(AZ), 0], [0, 0, 1]])
PLACE = POSE; _PL = json.load(open("scene_meta.json")).get("places", {}); POSE = _PL.get(PLACE, {}).get("pose", PLACE)   # 場所の名前でも姿勢の名前でもよい
R = np.load(f"posed_rest.npz"); P = np.load(f"posed_{POSE}.npz")
TAU = np.load("tau.npz"); META = json.load(open("tau_meta.json")); SM = json.load(open("scene_meta.json"))

# ---------- 寸法（mm）----------
if KIND == "patent":
    PAGE_W, PAGE_H, DRAW_W, DRAW_H = 210.0, 297.0, 170.0, 255.0
elif KIND == "paper":
    PAGE_W = 7.16 * 25.4; PAGE_H = PAGE_W * 0.62; DRAW_W, DRAW_H = PAGE_W, PAGE_H
else:
    PAGE_W, PAGE_H, DRAW_W, DRAW_H = 280.0, 175.0, 280.0, 175.0

L = np.array([-0.35, 0.55, 0.76]); L /= np.linalg.norm(L)  # 光（画面の座標：x 右、y 上、z 手前）


def scr(V):
    V = np.asarray(V) @ RZ.T
    return np.c_[V[:, 0], V[:, 2], -V[:, 1]]  # x, 上, 手前


def tones(V, F, n=4, keep=None, buf=0.0):
    S = scr(V); T = S[F]
    N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    k = np.ones(len(F), bool) if keep is None else keep
    front = (N[:, 2] > 0) & k
    lev = np.clip((np.clip(N @ L, 0, 1) * n).astype(int), 0, n - 1)
    pol = {i: unary_union([Polygon(T[j, :, :2]).buffer(buf) for j in np.where(front & (lev == i))[0] if Polygon(T[j, :, :2]).area > 0]) for i in range(n)}
    sil = unary_union([Polygon(t[:, :2]).buffer(buf) for t in T[k] if Polygon(t[:, :2]).area > 0])
    return pol, sil, float(S[:, 2].mean())


# ---------- 部品 ----------
skinV, skinF = P["skinV"], P["skinF"]
artV, artF = P["arteriesV"], P["arteriesF"]
veinV, veinF = P["veinsV"], P["veinsF"]
heartV, heartF = P["heartV"], P["heartF"]
vid = TAU["vid"]; parts = META["parts"]
# 図に入れる範囲：腕を横に＝頭から太ももまで（論文・図版）、特許は全身
ymin = 0.55 if (POSE == "T" and KIND != "patent") else -0.1
EPS = 0.0004  # 隙間を埋める膨らみ（m）

skin_sil = unary_union([Polygon(t[:, :2]).buffer(EPS) for t in scr(skinV)[skinF] if Polygon(t[:, :2]).area > 0 and t[:, 1].max() > ymin]).buffer(0.004).buffer(-0.004)
clip = Polygon([(-2, ymin), (2, ymin), (2, 3), (-2, 3)])
skin_sil = skin_sil.intersection(clip)

# 動脈：部位ごとに濃淡4段（図版・論文）、輪郭（特許）
art_items = []
for i, p in enumerate(parts):
    fm = artF[(vid[artF[:, 0]] == i)]
    if len(fm) == 0: continue
    yy = scr(artV[np.unique(fm)])[:, 1]
    if yy.max() < ymin: continue
    if KIND == "patent" and yy.min() > 1.45: continue   # 特許：頭の上のほうの細い枝は省く
    pol, sil, z = tones(artV, fm, buf=EPS)
    art_items.append((z, pol, sil.intersection(clip)))
# 静脈：つながりごと
vm = trimesh.Trimesh(veinV, veinF, process=False)
vein_items = []
for comp in vm.split(only_watertight=False):
    if comp.vertices[:, 2].max() < ymin: continue
    if KIND == "patent" and comp.vertices[:, 2].min() > 1.45: continue
    pol, sil, z = tones(comp.vertices, comp.faces, buf=EPS)
    vein_items.append((z, pol, sil.intersection(clip)))
hpol, hsil, hz = tones(heartV, heartF, buf=EPS)

# ---------- 注記の位置（安静時の最寄りの頂点 → 姿勢をつけた位置）----------
def posed_anchor(pos3):  # pos3：three.js の座標（x, 上, 手前）
    b = np.array([pos3[0], -pos3[2], pos3[1]])   # Blender の座標に戻す
    best = None
    for key in ("skinV", "arteriesV", "heartV"):
        d = np.linalg.norm(R[key] - b, axis=1); k = int(np.argmin(d))
        if best is None or d[k] < best[0]: best = (d[k], key, k)
    _, key, k = best
    return scr(P[key][k:k + 1])[0]
A = SM["anchors"]
LAB = [  # キー、符号（特許）、日本語、英語
    ("heart", 10, "心臓", "Heart"), ("aorta", 12, "大動脈", "Aortic arch"), ("carotid", 14, "総頸動脈", "Common carotid a."),
    ("brachial", 16, "上腕動脈", "Brachial a."), ("radial", 18, "橈骨動脈", "Radial a."), ("elRA", 20, "胸の電極（ECG）", "ECG electrode"),
    ("ear", 22, "耳クリップ（PPG）", "Ear PPG sensor"), ("finger", 24, "指先クリップ（PPG）", "Finger PPG sensor")]
anc = {k: posed_anchor(A[k]["pos"]) for k, *_ in LAB}

# ---------- 運転席の小道具（模式、体の後ろに描く）----------
from shapely.geometry import MultiPoint, LineString
def b3(p): p = np.asarray(p, float); return np.array([p[0], -p[2], p[1]])  # three.js → Blender
props = []
if _PL.get(PLACE, {}).get("props"):
    for p in _PL[PLACE]["props"]:
        if p["type"] == "box":
            c = np.array(p["pos"]); E = [np.array(e) * s_ / 2 for e, s_ in zip(p["basis"], p["size"])]
            pts = [b3(c + i * E[0] + j * E[1] + k * E[2]) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
            props.append((p["kind"], MultiPoint([tuple(q) for q in scr(np.array(pts))[:, :2]]).convex_hull))
        elif p["type"] == "wheel":
            c = np.array(p["pos"]); n = np.array(p["normal"]); u = np.cross(n, [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(n, u)
            ring = [b3(c + p["r"] * (np.cos(a) * u + np.sin(a) * v)) for a in np.linspace(0, 2 * np.pi, 73)]
            g = LineString([tuple(q) for q in scr(np.array(ring))[:, :2]]).buffer(p["tube"])
            spokes = [LineString([tuple(q) for q in scr(np.array([b3(c), b3(c + p["r"] * d)]))[:, :2]]).buffer(p["tube"] * 0.6) for d in (u, -u, -v)]
            props.append(("wheel", unary_union([g] + spokes)))
        elif p["type"] == "cyl":
            props.append(("frame", LineString([tuple(q) for q in scr(np.array([b3(p["a"]), b3(p["b"])]))[:, :2]]).buffer(p["r"])))

# ---------- 図の座標 → 紙の座標（mm）----------
minx, miny, maxx, maxy = unary_union([skin_sil] + [g for _, g in props]).bounds
label_w = 0.0 if KIND == "patent" else (33.0 if KIND == "paper" else 46.0)
avail_w = DRAW_W - 2 * label_w - 8; avail_h = DRAW_H - 10
sc = min(avail_w / (maxx - minx), avail_h / (maxy - miny))
if KIND != "patent":  # 紙の高さを図に合わせて詰める
    PAGE_H = (maxy - miny) * sc + 14; DRAW_H = PAGE_H
ox = (PAGE_W - (maxx - minx) * sc) / 2 - minx * sc
oy = (PAGE_H + (maxy - miny) * sc) / 2 + miny * sc
def tp(x, y): return ox + x * sc, oy - y * sc

def dpath(g, mina=1e-8):
    if g is None or g.is_empty: return ""
    out = []
    for p in getattr(g, "geoms", [g]):
        if not hasattr(p, "exterior") or p.area < mina: continue
        p = p.simplify(0.0006)
        for ring in [p.exterior, *p.interiors]:
            c = [tp(x, y) for x, y in ring.coords]
            out.append("M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in c) + "Z")
    return "".join(out)

# ---------- 色 ----------
if KIND == "patent":
    INK = "#000"
else:
    AC = ["#6e1c1f", "#a32a2e", "#c7363a", "#ee8a82"]; VC = ["#1c376b", "#2c56a0", "#3b6cc0", "#9dbdf0"]; HC = ["#6f2a27", "#93413b", "#b45f55", "#d48a7d"]
    if KIND == "paper":  # 白黒で印刷しても区別できる：動脈は濃く、静脈は淡く
        VC = ["#3b4f73", "#7f93b8", "#a9b9d6", "#d3dcec"]

svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{PAGE_W}mm" height="{PAGE_H}mm" viewBox="0 0 {PAGE_W} {PAGE_H}">',
       f'<rect width="{PAGE_W}" height="{PAGE_H}" fill="#fff"/>']
FONT = "Liberation Sans, Arial, Helvetica, sans-serif" if KIND == "paper" else "Noto Sans CJK JP, Noto Sans JP, sans-serif"

PROP_ORDER = {"floor": 0, "desk": 1, "seat": 2, "frame": 3, "screen": 4, "wheel": 5}
for kind, g in sorted(props, key=lambda t: PROP_ORDER[t[0]]):
    if KIND == "patent": svg.append(f'<path d="{dpath(g)}" fill="#fff" stroke="#000" stroke-width="0.3" stroke-linejoin="round"/>')
    else:
        fc = {"floor": "#eef1f4", "desk": "#e9dfcf", "seat": "#dfe4ea", "frame": "#aab3bd", "screen": "#3d4a5c", "wheel": "#5d6670"}[kind]
        svg.append(f'<path d="{dpath(g)}" fill="{fc}" stroke="#8d97a2" stroke-width="0.25" stroke-linejoin="round"/>')
if KIND == "patent":
    lw, lw2 = 0.4, 0.2
    svg.append(f'<path d="{dpath(skin_sil)}" fill="{"#fff" if props else "none"}" stroke="#000" stroke-width="{lw}" stroke-linejoin="round"/>')
    items = sorted([(z, sil) for z, _, sil in art_items] + [(z, sil) for z, _, sil in vein_items] + [(hz, hsil.intersection(clip))], key=lambda t: t[0])
    for z, sil in items:  # 白で塗ってから輪郭：手前の血管が奥の線を隠す
        svg.append(f'<path d="{dpath(sil)}" fill="#fff" stroke="#000" stroke-width="{lw2}" stroke-linejoin="round"/>')
else:
    svg.append(f'<path d="{dpath(skin_sil)}" fill="#f1e7dd" stroke="#8a7462" stroke-width="0.35"/>')
    items = sorted([(z, pol, AC) for z, pol, _ in art_items] + [(z, pol, VC) for z, pol, _ in vein_items] + [(hz, hpol, HC)], key=lambda t: t[0])
    for z, pol, C in items:
        svg.append("".join(f'<path d="{dpath(pol[k].intersection(clip))}" fill="{C[k]}"/>' for k in range(4)))

# センサー（実寸の四角と円、模式）
def box(c, w, h):
    x, y = tp(c[0], c[1]); W, H = w * sc, h * sc
    return f'<rect x="{x - W / 2:.2f}" y="{y - H / 2:.2f}" width="{W:.2f}" height="{H:.2f}" rx="{min(W, H) * 0.2:.2f}"'
st = 'fill="#fff" stroke="#000" stroke-width="0.2"' if KIND == "patent" else 'fill="#cfd8e0" fill-opacity="0.85" stroke="#4d5a66" stroke-width="0.25"'
svg.append(box(anc["finger"], 0.028, 0.024) + f' {st}/>')
svg.append(box(anc["ear"], 0.012, 0.02) + f' {st}/>')
for k in ("elRA",):
    x, y = tp(anc[k][0], anc[k][1]); svg.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{0.016 * sc:.2f}" {st}/>')
b = np.array(A["elLA"]["pos"]); bb = posed_anchor(A["elLA"]["pos"]); x, y = tp(bb[0], bb[1]); svg.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{0.016 * sc:.2f}" {st}/>')
bb = posed_anchor(A["elLL"]["pos"]); x, y = tp(bb[0], bb[1]); svg.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{0.016 * sc:.2f}" {st}/>')

# ---------- 名札・符号 ----------
pts = [(k, n, ja, en, *tp(anc[k][0], anc[k][1])) for k, n, ja, en in LAB]
if KIND == "patent":
    # 符号：約 5 mm、引出線 0.2 mm。図の外側の上下・左右に逃がす
    cx = PAGE_W / 2
    used = []
    side_col = AZ != 0  # 横から見た図：符号は体の後ろ側（左）に1列で並べる
    if side_col:
        colx = max(14.0, tp(minx, 0)[0] - 10); ys_ = sorted(pts, key=lambda t: t[5]); tys = [p[5] for p in ys_]
        for _ in range(200):
            moved = False
            for i in range(len(tys) - 1):
                if tys[i + 1] - tys[i] < 8: d = (8 - (tys[i + 1] - tys[i])) / 2; tys[i] -= d; tys[i + 1] += d; moved = True
            if not moved: break
        COL = {p[0]: t for p, t in zip(ys_, tys)}
    for k, n, ja, en, x, y in sorted(pts, key=lambda t: t[5]):
        dirx = -1 if (x < cx or side_col) else 1
        if side_col: tx, ty = colx, COL[k] - 1
        else:
            tx = min(max(x + dirx * 18, 24.0), PAGE_W - 24.0); ty = y - 10
            while any(abs(ty - u[1]) < 7 and abs(tx - u[0]) < 14 for u in used): ty -= 7
        used.append((tx, ty))
        svg.append(f'<path d="M{x:.2f} {y:.2f} L{tx - dirx * 1.5:.2f} {ty + 1:.2f}" stroke="#000" stroke-width="0.2" fill="none"/>')
        ta = "end" if dirx < 0 else "start"
        for extra in ('fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"', 'fill="#000"'):  # 白い縁取りで線の上でも読める
            svg.append(f'<text x="{tx:.2f}" y="{ty + 1.8:.2f}" font-size="5" font-family="Liberation Sans, Arial, sans-serif" text-anchor="{ta}" {extra}>{n}</text>')
    svg.append(f'<text x="{PAGE_W / 2:.1f}" y="{PAGE_H - 12:.1f}" font-size="5" font-family="Noto Sans CJK JP, sans-serif" text-anchor="middle">【図1】</text>')
else:
    fs = 3.2 if KIND == "paper" else 3.6
    midx = tp(0, 0)[0]; near = 0.08 * sc   # 体の中心に近いものは右の列へ（左右の数をそろえる）
    L_ = sorted([p for p in pts if p[4] < midx - near], key=lambda t: t[5]); R_ = sorted([p for p in pts if p[4] >= midx - near], key=lambda t: t[5])
    if AZ != 0: L_ = sorted(pts, key=lambda t: t[5]); R_ = []   # 横から見た図：名札は体の後ろ側（左）に1列
    def column(arr, side):
        if not arr: return
        gap = fs * 1.9; tys = [a[5] + fs * 0.35 for a in arr]
        for _ in range(200):  # 重なりを上下へ均等に広げて解く
            moved = False
            for i in range(len(tys) - 1):
                d = tys[i + 1] - tys[i]
                if d < gap: s_ = (gap - d) / 2; tys[i] -= s_; tys[i + 1] += s_; moved = True
            if not moved: break
        lo_, hi_ = fs * 1.2, PAGE_H - 3
        if tys[0] < lo_: tys = [t + lo_ - tys[0] for t in tys]
        if tys[-1] > hi_: tys = [t - (tys[-1] - hi_) for t in tys]
        for i, (k, n, ja, en, x, y) in enumerate(arr):
            ty = tys[i]; text = en if KIND == "paper" else ja
            tx = (label_w - 2) if side < 0 else (PAGE_W - label_w + 2)
            ex = tx + (1 if side < 0 else -1)
            svg.append(f'<path d="M{x:.2f} {y:.2f} L{ex:.2f} {ty - fs * 0.35:.2f}" stroke="#333" stroke-width="0.18" fill="none"/>')
            svg.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="0.55" fill="#111"/>')
            svg.append(f'<text x="{tx:.2f}" y="{ty:.2f}" font-size="{fs}" font-family="{FONT}" fill="#111" text-anchor="{"end" if side < 0 else "start"}">{text}</text>')
    column(L_, -1); column(R_, 1)
svg.append("</svg>")
s = "\n".join(svg)
open(OUT + ".svg", "w").write(s)
cairosvg.svg2pdf(bytestring=s.encode(), write_to=OUT + ".pdf")
cairosvg.svg2png(bytestring=s.encode(), write_to=OUT + ".png", output_width=int(PAGE_W / 25.4 * 300))
if KIND == "patent":
    open(OUT + "_符号の説明.txt", "w").write("【符号の説明】\n" + "\n".join(f"{n}　{ja.replace('（', '(').replace('）', ')')}" for k, n, ja, en in LAB) + "\n")
print(OUT, f"{PAGE_W:.1f}×{PAGE_H:.1f} mm", "arteries", len(art_items), "veins", len(vein_items))
