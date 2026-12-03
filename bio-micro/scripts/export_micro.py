"""bio-micro の静止画：組織の断面と光子の通り道を、論文（IEEE 両段 7.16 in、彩色）と特許（A4 縦、黒の線画と符号）の型で SVG・PDF・PNG に書く。
使い方：python3 export_micro.py <paper|patent> <finger|face> <出力の名前>
光子の道と吸われた場所はページと同じ（gen_beams.py の beams_<kind>.json）。断面は道の x と深さだけを使う（奥行きは潰す）。"""
import json, sys, math, cairosvg
KIND, SCN, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
P = json.load(open("params.json")); B = json.load(open(f"../cg/beams_{SCN}.json"))
PAT = KIND == "patent"
if PAT: PW, PH = 210.0, 297.0
else: PW = 7.16 * 25.4; PH = PW * (0.48 if SCN == "finger" else 0.56)
FONT = "Liberation Sans, Arial, sans-serif" if KIND == "paper" else "Noto Sans CJK JP, sans-serif"
WC = {"470": "#2f6fe0", "530": "#1f9e4a", "620": "#d9432f", "660": "#d9432f", "940": "#7a3fc4"}
CC = {"hbo2": "#e0302a", "hb": "#7d2fd0", "mel": "#9a6a3a", "tis": "#7d8794"}
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{PW}mm" height="{PH}mm" viewBox="0 0 {PW} {PH}">', f'<rect width="{PW}" height="{PH}" fill="#fff"/>']
lw, lw2 = (0.4, 0.2) if PAT else (0.3, 0.18)
ink = "#000" if PAT else "#333"
def fill(c): return "#fff" if PAT else c
labels = []   # (x, y, 符号, 日本語, 英語)

if SCN == "finger":
    R = P["finger"]["R"]; Ri = R - P["finger"]["epi"]; Rd = Ri - P["finger"]["derm"]; bx, bz, br = P["finger"]["bone"]
    sc = (120 if PAT else 0.8 * PH) / (2 * R + 6); cx = PW / 2; cy = (PH * 0.46) if PAT else PH * 0.47
    T = lambda x, z: (cx + x * sc, cy - z * sc)
    def circ(r, f, w=lw, x=0, z=0, sx=1, sz=1, dash=""):
        X, Y = T(x, z); svg.append(f'<ellipse cx="{X:.2f}" cy="{Y:.2f}" rx="{r*sx*sc:.2f}" ry="{r*sz*sc:.2f}" fill="{f}" stroke="{ink}" stroke-width="{w}" {dash}/>')
    circ(R, fill("#f1dcc6")); circ(Ri, fill("#f7d6cf"), lw2); circ(Rd, fill("#fbf0cf"), lw2)
    circ(br, fill("#f4eedf"), lw, bx, bz, 1.12, .82)
    for ax, az in P["finger"]["arteries"]:
        circ(P["finger"]["art_r"], fill("#c7363a"), lw, ax, az); circ(P["finger"]["art_r"] * .8, fill("#3b6cc0"), lw2, ax + (-.6 if ax < 0 else .6), az - .3)
    # 爪
    a0, a1 = math.pi / 2 - .5, math.pi / 2 + .5; x0, y0 = T((R + .35) * math.cos(a0), (R + .35) * math.sin(a0)); x1, y1 = T((R + .35) * math.cos(a1), (R + .35) * math.sin(a1))
    svg.append(f'<path d="M{x0:.2f} {y0:.2f} A{(R+.35)*sc:.2f} {(R+.35)*sc:.2f} 0 0 0 {x1:.2f} {y1:.2f}" fill="none" stroke="{ink}" stroke-width="{lw*2.2}"/>')
    # LED と受光部
    for x, c in ((-1, "#d9432f"), (1, "#7a3fc4")):
        X, Y = T(x - .55, R + 1.0); svg.append(f'<rect x="{X:.2f}" y="{Y:.2f}" width="{1.1*sc:.2f}" height="{.5*sc:.2f}" fill="{fill(c)}" stroke="{ink}" stroke-width="{lw}"/>')
    X, Y = T(-3.5, R + 1.5); svg.append(f'<rect x="{X:.2f}" y="{Y:.2f}" width="{7*sc:.2f}" height="{1.0*sc:.2f}" fill="{fill("#5d6670")}" stroke="{ink}" stroke-width="{lw}" fill-opacity="{1 if PAT else .25}"/>')
    X, Y = T(-1.5, -R - .1); svg.append(f'<rect x="{X:.2f}" y="{Y:.2f}" width="{3*sc:.2f}" height="{.45*sc:.2f}" fill="{fill("#1b2a55")}" stroke="{ink}" stroke-width="{lw}"/>')
    X, Y = T(-3.5, -R - .55); svg.append(f'<rect x="{X:.2f}" y="{Y:.2f}" width="{7*sc:.2f}" height="{1.0*sc:.2f}" fill="{fill("#5d6670")}" stroke="{ink}" stroke-width="{lw}" fill-opacity="{1 if PAT else .25}"/>')
    proj = lambda p: T(p[0], p[2])
    labels = [(*T(-1, R + 1.25), 30, "発光部（赤・赤外）", "LEDs (660 / 940 nm)"), (*T(R * .7, R * .72), 32, "表皮", "Epidermis"), (*T(-(Ri - .4) * .95, -(Ri - .4) * .3), 34, "真皮", "Dermis"),
              (*T(R * .3, -R * .35), 36, "皮下組織", "Subcutis"), (*T(bx + br * .6, bz), 38, "骨", "Bone"), (*T(*P["finger"]["arteries"][1]), 40, "指の動脈", "Digital artery"),
              (*T(0, -R - .35), 42, "受光部", "Photodiode")]
else:
    L = P["face"]["layers"]; HX = 1.35; ZB = 2.0
    sc = (150 if PAT else PW * .42) / (2 * HX); x0 = PW / 2; ytop = (PH * .32) if PAT else .62 * sc + 5
    T = lambda x, z: (x0 + x * sc, ytop - z * sc)   # z：上が 0、下が負
    for n, z0, z1, k in L:
        if z0 >= ZB: continue
        z1 = min(z1, ZB); X, Y = T(-HX, -z0); c = {"epidermis": "#e7c7a4", "papillary": "#f6cfc8", "reticular": "#fae3dc", "subcutis": "#fbf1cf", "muscle": "#f0c4bb"}[n]
        svg.append(f'<rect x="{X:.2f}" y="{Y:.2f}" width="{2*HX*sc:.2f}" height="{(z1-z0)*sc:.2f}" fill="{fill(c)}" stroke="{ink}" stroke-width="{lw2}"/>')
    X, Y = T(-HX, 0); svg.append(f'<rect x="{X:.2f}" y="{Y:.2f}" width="{2*HX*sc:.2f}" height="{ZB*sc:.2f}" fill="none" stroke="{ink}" stroke-width="{lw}"/>')
    for i in range(9):   # 毛細血管のループ
        x = -HX + (i + .5) * 2 * HX / 9; a, b = T(x - .03, -.33); c_, d = T(x, -.13); e, f = T(x + .03, -.33)
        svg.append(f'<path d="M{a:.2f} {b:.2f} Q{a:.2f} {d:.2f} {c_:.2f} {d:.2f} Q{e:.2f} {d:.2f} {e:.2f} {f:.2f}" fill="none" stroke="{ink if PAT else "#c7363a"}" stroke-width="{lw2*1.4}"/>')
    for zz, n, ra, rv in ((.38, 9, .018, .026), (1.62, 5, .045, .063)):
        for i in range(n):
            x = -HX + (i + .5) * 2 * HX / n; X, Y = T(x - ra * 1.6, -zz); svg.append(f'<circle cx="{X:.2f}" cy="{Y:.2f}" r="{ra*sc:.2f}" fill="{fill("#c7363a")}" stroke="{ink}" stroke-width="{lw2}"/>')
            X, Y = T(x + rv * 1.4, -zz); svg.append(f'<circle cx="{X:.2f}" cy="{Y:.2f}" r="{rv*sc:.2f}" fill="{fill("#3b6cc0")}" stroke="{ink}" stroke-width="{lw2}"/>')
    # 照明とカメラ（模式、上に置く）
    LZ = .9 if PAT else .55; lx, ly = T(-1.0, LZ); svg.append(f'<circle cx="{lx:.2f}" cy="{ly:.2f}" r="{.13*sc:.2f}" fill="{fill("#f6d55c")}" stroke="{ink}" stroke-width="{lw}"/>')
    kx, ky = T(1.15, LZ); svg.append(f'<rect x="{kx-.16*sc:.2f}" y="{ky-.1*sc:.2f}" width="{.32*sc:.2f}" height="{.2*sc:.2f}" fill="{fill("#3a414a")}" stroke="{ink}" stroke-width="{lw}"/>')
    S = {"light": [-1.0, -1.35, 1.0], "cam": [1.15, -1.45, 1.05]}
    def proj(p):
        if abs(p[0] - S["light"][0]) < 1e-3 and abs(p[2] - S["light"][2]) < 1e-3: return (lx, ly)
        if p[2] > .5: return (kx, ky) if p[0] > 0 else (lx, ly)
        return T(p[0], p[2])
    labels = [(lx, ly, 30, "照明", "Light source"), (kx, ky, 32, "カメラ", "RGB camera"), (*T(-HX + .15, -.05), 34, "表皮", "Epidermis"), (*T(-HX + .3, -.2), 36, "乳頭層の毛細血管", "Papillary capillaries"),
              (*T(HX - .25, -1.62), 38, "網状層の細動脈・細静脈", "Dermal plexus"), (*T(HX - .3, -1.9), 40, "皮下脂肪", "Subcutaneous fat")]

# 光子の道（吸われた所は丸、届いた光は矢印）
for i, b in enumerate(B):
    pts = [proj(p) for p in b["pts"]]
    if PAT and i % 2: continue
    col = ink if PAT else WC[b["wl"]]; dash = '' if (not PAT or b["wl"] in ("660", "530", "470")) else 'stroke-dasharray="1.2 0.8"'
    if PAT and b["wl"] in ("940", "620"): dash = 'stroke-dasharray="1.2 0.8"'
    svg.append(f'<path d="M' + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + f'" fill="none" stroke="{col}" stroke-width="{lw2}" stroke-opacity="{1 if PAT else .85}" stroke-linejoin="round" {dash}/>')
    x, y = pts[-1]
    if b["outcome"] in CC:
        svg.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{0.9 if PAT else 0.7}" fill="{"#000" if PAT else CC[b["outcome"]]}" stroke="#fff" stroke-width="0.15"/>')
    elif b["outcome"] == "back":
        x0_, y0_ = pts[-2]; a = math.atan2(y - y0_, x - x0_); h = 1.2
        svg.append(f'<path d="M{x:.2f} {y:.2f} L{x-h*math.cos(a-.4):.2f} {y-h*math.sin(a-.4):.2f} L{x-h*math.cos(a+.4):.2f} {y-h*math.sin(a+.4):.2f}Z" fill="{col}"/>')
# 名札・符号
if PAT:
    used = []
    for i, (x, y, n, ja, en) in enumerate(sorted(labels, key=lambda t: t[1])):
        side = -1 if x < PW / 2 else 1; tx = 22 if side < 0 else PW - 22; ty = y
        while any(abs(ty - u) < 7 for u in used): ty += 7
        used.append(ty); ex = tx + (2 if side < 0 else -2)
        svg.append(f'<path d="M{x:.2f} {y:.2f} L{ex:.2f} {ty-1.5:.2f}" stroke="#000" stroke-width="0.2" fill="none"/>')
        for extra in ('fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"', 'fill="#000"'):
            svg.append(f'<text x="{tx:.2f}" y="{ty:.2f}" font-size="5" font-family="Liberation Sans, Arial, sans-serif" text-anchor="{"end" if side < 0 else "start"}" {extra}>{n}</text>')
    svg.append(f'<text x="{PW/2:.1f}" y="{PH-12:.1f}" font-size="5" font-family="Noto Sans CJK JP, sans-serif" text-anchor="middle">【図{1 if SCN == "finger" else 2}】</text>')
    open(OUT + "_符号の説明.txt", "w").write("【符号の説明】\n" + "\n".join(f"{n}　{ja}" for *_, n, ja, en in labels) + "\n実線　赤（顔は青・緑）の光の通り道、破線　赤外（顔は赤）の光の通り道、黒丸　光が吸収された位置、矢印　受光部に届いた光\n")
else:
    fs = 2.9; Lx = [l for l in labels if l[0] < PW / 2]; Rx = [l for l in labels if l[0] >= PW / 2]
    for col_, side in ((Lx, -1), (Rx, 1)):
        ys = sorted(col_, key=lambda t: t[1]); prev = -9
        for x, y, n, ja, en in ys:
            ty = max(y, prev + fs * 1.8); prev = ty; tx = 3 if side < 0 else PW - 3
            ex = tx + (d := (1 if side < 0 else -1)) * (len(en) * fs * .52 + 1)
            svg.append(f'<path d="M{x:.2f} {y:.2f} L{ex:.2f} {ty-fs*.35:.2f}" stroke="#555" stroke-width="0.15" fill="none"/><circle cx="{x:.2f}" cy="{y:.2f}" r="0.45" fill="#111"/>')
            svg.append(f'<text x="{tx:.2f}" y="{ty:.2f}" font-size="{fs}" font-family="{FONT}" fill="#111" text-anchor="{"start" if side < 0 else "end"}">{en}</text>')
    # 凡例
    lg = [("660", "Red 660 nm"), ("940", "IR 940 nm")] if SCN == "finger" else [("470", "Blue 470 nm"), ("530", "Green 530 nm"), ("620", "Red 620 nm")]
    x = 4; y = PH - 4
    for w, t in lg: svg.append(f'<line x1="{x}" y1="{y-1}" x2="{x+5}" y2="{y-1}" stroke="{WC[w]}" stroke-width="0.5"/><text x="{x+6}" y="{y}" font-size="2.6" font-family="{FONT}">{t}</text>'); x += 6 + len(t) * 1.45 + 4
    for k, t in (("hbo2", "absorbed by HbO2"), ("hb", "by Hb"), ("mel", "by melanin"), ("tis", "by tissue/water")):
        svg.append(f'<circle cx="{x+1}" cy="{y-1}" r="0.7" fill="{CC[k]}"/><text x="{x+2.5}" y="{y}" font-size="2.6" font-family="{FONT}">{t}</text>'); x += 3 + len(t) * 1.4 + 3
svg.append("</svg>"); s = "\n".join(svg)
open(OUT + ".svg", "w").write(s); cairosvg.svg2pdf(bytestring=s.encode(), write_to=OUT + ".pdf"); cairosvg.svg2png(bytestring=s.encode(), write_to=OUT + ".png", output_width=int(PW / 25.4 * 300))
print(OUT, f"{PW:.0f}×{PH:.0f} mm")
