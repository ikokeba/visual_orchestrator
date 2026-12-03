"""場所ごとの小道具・カメラ・見え方を scene_meta.json に書く（props.py の後継）。
場所は props_cfg.json の "places"。1つの場所 = 姿勢 + 小道具の部品の並び + カメラ。
小道具は、姿勢をつけた体（posed_<姿勢>.npz）の部位から位置を決める（お尻の下、背中の後ろ、手の下、目の前など）。
寸法は模式の代表値。座標は three.js（y 上、+z 前、m）。"""
import numpy as np, json
CFG = json.load(open("props_cfg.json")); MQ = np.load("mannequin.npz"); BN = MQ["B"]
meta = json.load(open("scene_meta.json")); P = json.load(open("poses.json"))
t3 = lambda v: np.array([v[..., 0], v[..., 2], -v[..., 1]]).T
def nrm(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def box(c, ex, ey, ez, size, kind): return {"type": "box", "kind": kind, "pos": list(np.round(c, 4)), "basis": [list(np.round(nrm(e), 4)) for e in (ex, ey, ez)], "size": list(np.round(size, 4))}
def abox(c, size, kind): return box(c, [1, 0, 0], [0, 1, 0], [0, 0, 1], size, kind)
X, Y, Z = [1, 0, 0], [0, 1, 0], [0, 0, 1]

class Body:
    def __init__(s, pose):
        d = np.load(f"posed_{pose}.npz"); s.S = t3(d["skinV"])
    def part(s, b): return s.S[BN == b]
    @property
    def hips(s): return s.part("hips")
    def eyes(s):
        head = s.part("head"); ey = head[:, 1].max() - CFG["eye_drop"]; band = head[np.abs(head[:, 1] - ey) < .015]; ez = band[:, 2].max() - .018
        return [[-.032, ey, ez], [.032, ey, ez]], np.array([0, ey, ez])
    def feet(s): return np.vstack([s.part("foot.R"), s.part("foot.L")])
    def hands(s): return (s.part("hand.R").mean(0) + s.part("hand.L").mean(0)) / 2, s.part("hand.R").mean(0), s.part("hand.L").mean(0)

def seat_parts(b, o, out):
    """座面・背もたれ・ヘッドレスト（体に合わせる）。o：w（幅）、headrest、tilt、kind、arms（ひじ掛け）"""
    H = b.hips; zb = H[:, 1].min(); th = np.vstack([b.part("thigh.R"), b.part("thigh.L")]); back_z = H[:, 2].min(); knee_z = th[:, 2].max()
    w = o.get("w", CFG["seat_w"]); kind = o.get("kind", "seat"); t = CFG["cushion_t"] * o.get("thick", 1)
    tilt = np.radians(o.get("tilt", CFG["cushion_tilt_deg"])); ez = np.array([0, np.sin(tilt), np.cos(tilt)]); ey = np.array([0, np.cos(tilt), -np.sin(tilt)])
    L = (knee_z - 0.10) - (back_z - 0.02); cz = (knee_z - 0.10 + back_z - 0.02) / 2
    out.append(box([0, zb - t / 2 + CFG["sink"] + (cz - back_z) * np.tan(tilt) * .5, cz], X, ey, ez, [w, t, L], kind))
    ys = np.linspace(zb + .10, zb + .55, 12); zbk = [H[np.abs(H[:, 1] - yy) < .02, 2].min() for yy in ys]
    k, c0 = np.polyfit(ys, zbk, 1); ax = nrm([0, 1, k]); bz = nrm([0, -k, 1]); hb = o.get("back_h", CFG["back_h"]); yc = zb + .03 + hb / 2 * ax[1]
    out.append(box(np.array([0, yc, k * yc + c0]) - bz * (CFG["back_t"] / 2 - CFG["sink"]), X, ax, bz, [w * .92, hb, CFG["back_t"]], kind))
    if o.get("headrest"):
        head = b.part("head"); out.append(box([0, head[:, 1].mean() - .02, head[:, 2].min() - CFG["back_t"] * .45 + .005], X, ax, bz, [.24, .17, CFG["back_t"] * .9], kind))
    if o.get("arms"):
        for sx in (-1, 1): out.append(abox([sx * (w / 2 + .07), zb + .12, cz], [.14, .34, L + .1], kind))
    if o.get("pedestal"):   # 事務いすの脚
        out.append({"type": "cyl", "kind": "frame", "a": [0, zb - t, cz], "b": [0, b.feet()[:, 1].min() + .06, cz], "r": .025})
        for a in np.linspace(0, 2 * np.pi, 6)[:-1]:
            out.append({"type": "cyl", "kind": "frame", "a": [0, b.feet()[:, 1].min() + .05, cz], "b": [np.cos(a) * .3, b.feet()[:, 1].min() + .03, cz + np.sin(a) * .3], "r": .015})
    return dict(zb=zb, back_z=back_z, knee_z=knee_z, cz=cz)

def floor(b, out, front=.12, back=None, w=None):
    F = b.feet(); fy = F[:, 1].min(); z0 = F[:, 2].max() + front; z1 = (b.hips[:, 2].min() - .05) if back is None else back
    out.append(abox([0, fy - .012, (z0 + z1) / 2], [w or CFG["seat_w"] * 1.6, .02, abs(z0 - z1)], "floor")); return fy

def place(name, spec):
    b = Body(spec["pose"]); out = []; extra = []; info = {}
    eyes, emid = b.eyes(); hc, hR, hL = b.hands(); fy = None
    for it in spec["items"]:
        t = it["t"]
        if t == "seat": info.update(seat_parts(b, it, out))
        elif t == "floor": fy = floor(b, out, it.get("front", .12), it.get("back"), it.get("w"))
        elif t == "wheel":
            sh = (b.part("upper_arm.R").mean(0) + b.part("upper_arm.L").mean(0)) / 2; n = nrm(sh - hc); n = nrm(n * [0, 1, 1])
            rad = max(CFG["wheel_r_min"], np.linalg.norm(hR - hL) / 2); info["wheel"] = hc
            out.append({"type": "wheel", "kind": "wheel", "pos": list(np.round(hc, 4)), "normal": list(np.round(n, 4)), "r": round(rad, 4), "tube": CFG["wheel_tube"]})
            out.append({"type": "cyl", "kind": "frame", "a": list(np.round(hc, 4)), "b": list(np.round(hc - n * CFG["column_len"], 4)), "r": .022}); extra += [hc + [0, rad, 0], hc - [0, rad, 0]]
        elif t == "pedal":
            fr = b.part("foot.R"); ball = fr[fr[:, 2] > np.percentile(fr[:, 2], 70)].mean(0); pt = np.radians(CFG["pedal_deg"]); pz = np.array([0, np.sin(pt), np.cos(pt)])
            out.append(box(ball + np.array([0, -.015, .03]) - pz * .02, X, np.cross(pz, X), pz, [.07, .11, .012], "frame"))
        elif t == "dash":     # 助手席の前のダッシュボード（目の高さの少し下、ひざの前）
            out.append(abox([0, emid[1] - .38, info["knee_z"] + .35], [.9, .22, .45], "seat"))
        elif t == "frontseat":   # 後部座席から見た前の席の背もたれ
            out.append(box([0, info["zb"] + .45, info["knee_z"] + .18], X, nrm([0, 1, .25]), nrm([0, -.25, 1]), [.5, .75, .1], "seat"))
        elif t == "desk" or t == "bench" or t == "labtable":
            h = it.get("h_off", -.025); top = min(hR[1], hL[1]) - .02 + h; d = it.get("d", .7); wd = it.get("w", 1.2)
            z0 = min(hR[2], hL[2]) - it.get("under", .25); zc = z0 + d / 2; fy_ = fy if fy is not None else b.feet()[:, 1].min()
            out.append(abox([0, top - .015, zc], [wd, .03, d], "desk"))
            for sx in (-1, 1):
                for sz in (-1, 1): out.append({"type": "cyl", "kind": "frame", "a": [sx * (wd / 2 - .04), top - .03, zc + sz * (d / 2 - .04)], "b": [sx * (wd / 2 - .04), fy_, zc + sz * (d / 2 - .04)], "r": .015})
            info["desk_top"] = top; info["desk_zc"] = zc; info["desk_far"] = z0 + d
        elif t == "monitor":
            mz = info["desk_far"] - .12; my = emid[1] - .08
            out.append(abox([0, my, mz], [.6, .36, .03], "screen")); out.append({"type": "cyl", "kind": "frame", "a": [0, my - .18, mz + .02], "b": [0, info["desk_top"], mz + .02], "r": .02})
            info["cam_top"] = np.array([0, my + .19, mz - .02])
        elif t == "keyboard": out.append(abox([0, info["desk_top"] + .012, min(hR[2], hL[2]) + .04], [.42, .02, .14], "frame"))
        elif t == "tv":
            tz = emid[2] + it.get("dist", 2.0); ty = emid[1] + .05
            out.append(abox([0, ty, tz], [1.1, .64, .05], "screen")); out.append(abox([0, (fy or 0) + .25, tz + .05], [1.3, .5, .4], "seat")); info["cam_top"] = np.array([0, ty + .34, tz - .03])
            out.append(abox([0, (fy or 0) + .2, (emid[2] + tz) / 2], [.8, .04, .45], "desk"))   # 低いテーブル
            extra += [[0, ty + .34, tz], [.6, ty, tz]]
        elif t == "bins":
            for k, x in enumerate((-.35, 0, .35)): out.append(abox([x, info["desk_top"] + .05, info["desk_zc"] + .12], [.22, .1, .16], "seat"))
        elif t == "fingerclip":   # ラボ：指先の PPG と、腕のカフの模式
            out.append(abox([hR[0], hR[1] + .005, hR[2] + .06], [.03, .03, .04], "frame"))
            ua = b.part("upper_arm.R").mean(0); out.append({"type": "cyl", "kind": "seat", "a": list(ua + [0, .05, 0]), "b": list(ua - [0, .05, 0]), "r": .055})
        elif t == "tripod":
            p = emid + np.array(it.get("offset", [0, 0, .8])); fy_ = fy if fy is not None else b.feet()[:, 1].min()
            for a in np.linspace(0, 2 * np.pi, 4)[:-1]: out.append({"type": "cyl", "kind": "frame", "a": list(p - [0, .05, 0]), "b": [p[0] + np.cos(a) * .25, fy_, p[2] + np.sin(a) * .25], "r": .01})
        elif t == "overhead":   # FA の天井の梁（カメラを付ける）
            out.append(abox([0, emid[1] + .75, emid[2] + .55], [1.6, .06, .06], "frame"))
    cams = []
    for c in spec.get("cameras", []):
        base = {"column": info.get("wheel"), "eyes": emid, "monitor": info.get("cam_top"), "tv": info.get("cam_top")}[c["mount"]]
        pos = np.asarray(base) + np.array(c.get("offset", [0, 0, 0])); aim = emid + np.array(c.get("aim_offset", [0, 0, 0]))
        cams.append({"name": c["name"], "label": c["label"], "pos": list(np.round(pos, 4)), "aim": list(np.round(aim, 4)), "hfov": c["hfov"], "vfov": c["vfov"], "range": c["range"], "color": c.get("color", "#37c871")}); extra.append(pos)
    allp = np.vstack([b.S] + ([np.array(extra, float)] if extra else []) + [np.array([[0, (fy if fy is not None else b.S[:, 1].min()), 0]])])
    az = spec.get("az", 0); xa = np.array([np.cos(az), 0, -np.sin(az)]); px = allp @ xa; y = allp[:, 1]; mid = (px.max() + px.min()) / 2; m = spec.get("margin", 1.22)
    view = {"az": az, "w": round(float(px.max() - px.min()) * m, 3), "h": round(float(y.max() - y.min()) * m, 3), "y": round(float((y.max() + y.min()) / 2), 3), "cx": round(float(xa[0] * mid), 3), "cz": round(float(xa[2] * mid), 3)}
    view.update(spec.get("view", {}))
    pkg = None
    if spec.get("car"):   # 車室の寸法（SAE J1100 の定義で測る）
        import math
        d = np.load(f"posed_{spec['pose']}.npz"); Nn = list(d["bonesN"]); Hh = d["bonesH"]
        hipb = (Hh[Nn.index("thigh.R")] + Hh[Nn.index("thigh.L")]) / 2; heel = d["skinV"][:, 2].min(); tor = Hh[Nn.index("neck")] - Hh[Nn.index("hips")]
        pkg = {"H30": round(float(hipb[2] - heel) * 1000), "A40": round(math.degrees(math.atan2(tor[1], tor[2])), 1), "cushion": CFG["cushion_tilt_deg"], "range": {k: v for k, v in CFG["package"].items() if not k.startswith("_")}}
    return {"pose": spec["pose"], "label": spec["label"], "props": out, "cams": cams, "pkg": pkg, "eyes": [list(np.round(e, 4)) for e in eyes], "view": view}

PL = {k: place(k, v) for k, v in CFG["places"].items()}
meta["places"] = PL
meta["poses"] = {k: {bn: [v[0], v[2], -v[1]] for bn, v in p.items()} for k, p in P.items()}
meta["views"] = {k: v["view"] for k, v in PL.items()}
json.dump(meta, open("scene_meta.json", "w"), ensure_ascii=False)
for k, v in PL.items(): print(k, v["pose"], len(v["props"]), "props", len(v["cams"]), "cams", v["view"])
