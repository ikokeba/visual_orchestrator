"""姿勢ごとの見え方（枠・既定の向き）と、運転席の小道具（座面・背もたれ・ハンドル・床・ペダル）を scene_meta.json に足す。
寸法は模式的な値。設定 CFG で変えられる。座標は three.js（y 上、+z 前、m）。"""
import numpy as np, json
CFG = json.load(open("props_cfg.json"))
MQ = np.load("mannequin.npz"); BN = MQ["B"]
meta = json.load(open("scene_meta.json"))
P = json.load(open("poses.json"))
t3 = lambda v: np.array([v[..., 0], v[..., 2], -v[..., 1]]).T if np.ndim(v) > 1 else np.array([v[0], v[2], -v[1]])
def nrm(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def box(c, ex, ey, ez, size, kind):  # 中心、軸（three 座標）、大きさ
    return {"type": "box", "kind": kind, "pos": list(np.round(c, 4)), "basis": [list(np.round(nrm(e), 4)) for e in (ex, ey, ez)], "size": list(np.round(size, 4))}
props = []; views = {}
for name in ("rest", "T", "seat"):
    d = np.load(f"posed_{name}.npz"); S = t3(d["skinV"])
    if name == "seat":
        part = lambda b: S[BN == b]
        gR = part("hand.R").mean(0); gL = part("hand.L").mean(0); c = (gR + gL) / 2
        sh = (part("upper_arm.R")[:, :].mean(0) + part("upper_arm.L").mean(0)) / 2
        n = nrm(sh - c); n = nrm(n * [0, 1, 1])                     # ハンドルの面は運転者の胸を向く
        rad = max(CFG["wheel_r_min"], np.linalg.norm(gR - gL) / 2)
        props.append({"type": "wheel", "kind": "wheel", "pos": list(np.round(c, 4)), "normal": list(np.round(n, 4)), "r": round(rad, 4), "tube": CFG["wheel_tube"]})
        props.append({"type": "cyl", "kind": "frame", "a": list(np.round(c, 4)), "b": list(np.round(c - n * CFG["column_len"], 4)), "r": 0.022})
        H = part("hips"); zb = H[:, 1].min()
        th = np.vstack([part("thigh.R"), part("thigh.L")])
        back_z = H[:, 2].min(); knee_z = th[:, 2].max()
        # 座面：お尻の下から膝の手前まで。前を少し上げる
        tilt = np.radians(CFG["cushion_tilt_deg"]); ez = np.array([0, np.sin(tilt), np.cos(tilt)]); ey = np.array([0, np.cos(tilt), -np.sin(tilt)])
        L = (knee_z - 0.10) - (back_z - 0.02); cz = (knee_z - 0.10 + back_z - 0.02) / 2
        cc = np.array([0, zb - CFG["cushion_t"] / 2 + CFG["sink"] + (cz - back_z) * np.tan(tilt) * 0.5, cz])
        props.append(box(cc, [1, 0, 0], ey, ez, [CFG["seat_w"], CFG["cushion_t"], L], "seat"))
        # 背もたれ：背中の一番後ろの線（高さごと）に合わせる
        ys = np.linspace(zb + 0.10, zb + 0.55, 12); zbk = []
        for yy in ys:
            m = np.abs(H[:, 1] - yy) < 0.02; zbk.append(H[m, 2].min())
        k, c0 = np.polyfit(ys, zbk, 1); ax = nrm([0, 1, k]); bz = nrm([0, -k, 1])
        hb = CFG["back_h"]; yc = zb + 0.03 + hb / 2 * ax[1]
        cb = np.array([0, yc, k * yc + c0]) - bz * (CFG["back_t"] / 2 - CFG["sink"])
        props.append(box(cb, [1, 0, 0], ax, bz, [CFG["seat_w"] * 0.92, hb, CFG["back_t"]], "seat"))
        head = part("head"); yh = head[:, 1].mean() - 0.02
        hr = np.array([0, yh, head[:, 2].min() - CFG["back_t"] * 0.45 + 0.005])
        props.append(box(hr, [1, 0, 0], ax, bz, [0.24, 0.17, CFG["back_t"] * 0.9], "seat"))
        # 床とペダル
        fr = part("foot.R"); fl = part("foot.L"); fy = min(fr[:, 1].min(), fl[:, 1].min())
        fz0 = max(fr[:, 2].max(), fl[:, 2].max()) + 0.12; fz1 = back_z - 0.05
        props.append(box([0, fy - 0.012, (fz0 + fz1) / 2], [1, 0, 0], [0, 1, 0], [0, 0, 1], [CFG["seat_w"] * 1.6, 0.02, abs(fz0 - fz1)], "floor"))
        ball = fr[fr[:, 2] > np.percentile(fr[:, 2], 70)].mean(0)
        pt = np.radians(CFG["pedal_deg"]); pz = np.array([0, np.sin(pt), np.cos(pt)])
        props.append(box(ball + np.array([0, -0.015, 0.03]) - pz * 0.02, [1, 0, 0], np.cross(pz, [1, 0, 0]), pz, [0.07, 0.11, 0.012], "frame"))
        allp = np.vstack([S, [c + n * 0 + rad * np.array([0, 1, 0]), c - rad * np.array([0, 1, 0]), [0, fy, fz0]]])
    else:
        allp = S
    az = CFG["az"][name]; xa = np.array([np.cos(az), 0, -np.sin(az)])
    px = allp @ xa; y = allp[:, 1]; cen = allp.mean(0) * [1, 0, 1]
    mid = (px.max() + px.min()) / 2
    views[name] = {"az": az, "w": round(float(px.max() - px.min()), 3), "h": round(float(y.max() - y.min()), 3), "y": round(float((y.max() + y.min()) / 2), 3),
                   "cx": round(float(xa[0] * mid), 3), "cz": round(float(xa[2] * mid), 3)}
for k, o in CFG.get("view_override", {}).items(): views[k].update(o)
for k, f in CFG.get("view_margin", {}).items(): views[k]["w"] = round(views[k]["w"] * f, 3); views[k]["h"] = round(views[k]["h"] * f, 3)
# three.js の姿勢：Blender の向き (x,y,z) → (x, z, -y)
meta["poses"] = {k: {b: [v[0], v[2], -v[1]] for b, v in p.items()} for k, p in P.items()}
meta["views"] = views; meta["props"] = props
json.dump(meta, open("scene_meta.json", "w"), ensure_ascii=False)
print(json.dumps(views, ensure_ascii=False)); print(len(props), "props")
