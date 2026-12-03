"""可動式マネキンの形を作る。
胴と手足は、BodyParts3D の皮膚を輪切りにした断面（角度ごとの半径）をなめらかにつないだ筒にする。
両端は丸く閉じる。顔・手・足だけは BodyParts3D の皮膚をそのまま使う。
出力 mannequin.npz：V（mm）、F、B（頂点ごとの骨の名前）"""
import numpy as np, json
from scipy.ndimage import gaussian_filter1d
M = np.load("meshes.npz"); V0 = M["skinV"]; SF = M["skinF"]
SEG = np.load("skinseg.npy"); J = {k: np.array(v, float) for k, v in json.load(open("joints_mm.json")).items()}
parts = []  # (V, F, bone)

def frame(u):
    ref = np.array([1.0, 0, 0]) if abs(u[0]) < 0.9 else np.array([0, -1.0, 0])
    e1 = ref - (ref @ u) * u; e1 /= np.linalg.norm(e1); e2 = np.cross(u, e1); return e1, e2

def loft(P, a, b, nt, nb, ext0=0.0, ext1=0.0, cap0=0.5, cap1=0.5, sig_t=1.2, sig_a=1.5, pct=96):
    """P の点を a→b の軸で輪切りにし、角度ごとの半径で筒を作る。ext は両端をのばす長さ（mm）、cap は丸い蓋の深さ（半径に対する比）。"""
    L = np.linalg.norm(b - a); u = (b - a) / L; e1, e2 = frame(u)
    t = (P - a) @ u; ts = np.linspace(0, L, nt); w = L / (nt - 1) * 0.9
    C = np.zeros((nt, 3)); R = np.full((nt, nb), np.nan)
    for i, ti in enumerate(ts):
        m = np.abs(t - ti) < w
        if m.sum() < 8: C[i] = np.nan; continue
        Q = P[m]; C[i] = Q.mean(0) - ((Q.mean(0) - a) @ u - ti) * u
    ok = ~np.isnan(C[:, 0])
    for k in range(3): C[:, k] = np.interp(ts, ts[ok], C[ok, k])
    for k in range(3): C[:, k] = gaussian_filter1d(C[:, k], 2.0, mode="nearest")
    for i, ti in enumerate(ts):
        m = np.abs(t - ti) < w
        if m.sum() < 8: continue
        q = P[m] - C[i]; q -= np.outer(q @ u, u)
        ang = np.arctan2(q @ e2, q @ e1); r = np.linalg.norm(q, axis=1); bi = ((ang + np.pi) / (2 * np.pi) * nb).astype(int) % nb
        for j in range(nb):
            s = r[bi == j]
            if len(s): R[i, j] = np.percentile(s, pct)
    for i in range(nt):  # 角度の穴をうめる（円環）
        row = R[i]; g = ~np.isnan(row)
        if g.sum() >= 3:
            x = np.arange(nb); xp = np.r_[x[g] - nb, x[g], x[g] + nb]; R[i] = np.interp(x, xp, np.tile(row[g], 3))
    for j in range(nb):
        col = R[:, j]; g = ~np.isnan(col); R[:, j] = np.interp(ts, ts[g], col[g])
    R = gaussian_filter1d(R, sig_a, axis=1, mode="wrap"); R = gaussian_filter1d(R, sig_t, axis=0, mode="nearest")
    # 両端をのばす
    if ext0 > 0: ts = np.r_[-ext0, ts]; C = np.r_[[C[0] - ext0 * u], C]; R = np.r_[[R[0]], R]
    if ext1 > 0: ts = np.r_[ts, L + ext1]; C = np.r_[C, [C[-1] + ext1 * u]]; R = np.r_[R, [R[-1]]]
    # 丸い蓋：端の輪を縮めながら外へ
    def cap(Ci, Ri, sgn, depth, n=6):
        rings = []
        for k in range(1, n + 1):
            th = k / n * np.pi / 2; rings.append((Ci + sgn * u * depth * Ri.mean() * np.sin(th), Ri * np.cos(th) + 1e-3))
        return rings
    rings = [(C[i], R[i]) for i in range(len(ts))]
    rings = cap(C[0], R[0], -1, cap0)[::-1] + rings + cap(C[-1], R[-1], 1, cap1)
    ang = (np.arange(nb) + 0.5) / nb * 2 * np.pi - np.pi
    dirs = np.outer(np.cos(ang), e1) + np.outer(np.sin(ang), e2)
    Vv = np.vstack([c + r[:, None] * dirs for c, r in rings]); n = len(rings); F = []
    for i in range(n - 1):
        for j in range(nb):
            a0 = i * nb + j; a1 = i * nb + (j + 1) % nb; b0 = a0 + nb; b1 = a1 + nb; F += [[a0, b0, a1], [a1, b0, b1]]
    # 両端の極
    Vv = np.vstack([Vv, rings[0][0], rings[-1][0]]); p0 = len(Vv) - 2; p1 = len(Vv) - 1
    for j in range(nb):
        F.append([p0, j, (j + 1) % nb]); F.append([p1, (n - 1) * nb + (j + 1) % nb, (n - 1) * nb + j])
    F = np.array(F)
    # 面の向きを外向きにそろえる
    cen = Vv.mean(0); W = Vv[F]; N = np.cross(W[:, 1] - W[:, 0], W[:, 2] - W[:, 0])
    if ((W.mean(1) - cen) * N).sum() < 0: F = F[:, ::-1]
    return Vv, F

def piece(name):  # BodyParts3D の皮膚の一部（その部品だけの面）
    m = SEG[SF]; keep = (m[:, 0] == name) & (m[:, 1] == name) & (m[:, 2] == name)
    F = SF[keep]; u = np.unique(F); remap = -np.ones(len(V0), int); remap[u] = np.arange(len(u)); return V0[u], remap[F]

# 胴：首の中ほどまで（頭の切り口に少し重ねる）
zc = (J["neck"][2] + J["head"][2]) / 2
tor = V0[(SEG == "hips") | ((SEG == "head") & (V0[:, 2] < zc + 15))]
zb = tor[:, 2].min()
a = np.array([0, 0, zb + 5.0]); b = np.array([0, 0, zc + 4.0])
parts.append((*loft(tor, a, b, 64, 64, cap0=0.3, cap1=0.05, sig_t=1.5, sig_a=1.2), "hips"))
# 頭：BodyParts3D のまま。首の切り口は水平な面で切りそろえる（ぎざぎざを出さない）
def clip_above(V, F, z0):
    V = list(map(np.asarray, V)); out = []; cache = {}
    def cut(i, j):
        k = (min(i, j), max(i, j))
        if k not in cache:
            a, b = V[i], V[j]; t = (z0 - a[2]) / (b[2] - a[2]); V.append(a + t * (b - a)); cache[k] = len(V) - 1
        return cache[k]
    for f in F:
        up = [V[i][2] >= z0 for i in f]
        if all(up): out.append(list(f)); continue
        if not any(up): continue
        poly = []
        for e in range(3):
            i, j = f[e], f[(e + 1) % 3]
            if up[e]: poly.append(i)
            if up[e] != up[(e + 1) % 3]: poly.append(cut(i, j))
        for k in range(1, len(poly) - 1): out.append([poly[0], poly[k], poly[k + 1]])
    V = np.array(V); F = np.array(out); u = np.unique(F); rm = -np.ones(len(V), int); rm[u] = np.arange(len(u)); return V[u], rm[F]
hm = (SEG == "head") | (V0[:, 2] > zc - 30)
hm &= ~np.isin(SEG, [f"{p}.{s}" for p in ("upper_arm", "forearm", "hand") for s in "RL"])
fm = hm[SF].all(1); HV, HF = clip_above(V0, SF[fm], zc - 8)
parts.append((HV, HF, "head"))
for s in "RL":
    for seg, j0, j1, bone in (("upper_arm", "shoulder", "elbow", "upper_arm"), ("forearm", "elbow", "wrist", "forearm"),
                              ("thigh", "hip", "knee", "thigh"), ("shin", "knee", "ankle", "shin")):
        P = V0[SEG == f"{seg}.{s}"]
        # 太ももは股の付け根にかかる皮膚も使う
        a, b = J[f"{j0}.{s}"], J[f"{j1}.{s}"]
        parts.append((*loft(P, a, b, 30, 36, cap0=0.55, cap1=0.55, sig_t=1.0, sig_a=1.3), f"{bone}.{s}"))
    parts.append((*piece(f"hand.{s}"), f"hand.{s}"))
    parts.append((*piece(f"foot.{s}"), f"foot.{s}"))
V = []; F = []; B = []; o = 0; NAMES = []
for v, f, bn in parts:
    V.append(v); F.append(f + o); B += [bn] * len(v); o += len(v); NAMES.append((bn, len(v), len(f)))
np.savez("mannequin.npz", V=np.vstack(V), F=np.vstack(F), B=np.array(B))
print(NAMES)
