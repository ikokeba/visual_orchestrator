"""bio-micro：光の通り道のモンテカルロ（散乱だけ）。
吸収は 0 で走らせ、受かった光子ごとに部位ごとの道のり L_i を記録する。
ページ側で I = Σ exp(-Σ μa_i L_i) を計算すれば、SpO2・血の量・メラニンを変えても計算し直さずに済む（微視的 Beer–Lambert）。
単位は mm。顔：層の板（z は表面から下向き）。指：y 方向に長い円柱の断面（x 横、z 上が爪側）。"""
import numpy as np, json, sys, time
P = json.load(open("params.json")); g = P["g"]; NT = P["n_tissue"]; rng = np.random.default_rng(7)

def musp(kind, wl):
    a, fr, b = P["scat"][kind]; x = wl / 500.0; return a * (fr * x ** -4 + (1 - fr) * x ** -b)

def hg(dirs, g):
    n = len(dirs); xi = rng.random(n)
    ct = (1 + g * g - ((1 - g * g) / (1 - g + 2 * g * xi)) ** 2) / (2 * g); st = np.sqrt(np.clip(1 - ct * ct, 0, 1)); ph = 2 * np.pi * rng.random(n)
    ux, uy, uz = dirs.T; den = np.sqrt(np.clip(1 - uz * uz, 1e-12, 1))
    nx = st * (ux * uz * np.cos(ph) - uy * np.sin(ph)) / den + ux * ct
    ny = st * (uy * uz * np.cos(ph) + ux * np.sin(ph)) / den + uy * ct
    nz = -st * np.cos(ph) * den + uz * ct
    flat = np.abs(uz) > 0.99999
    if flat.any():
        nx[flat] = st[flat] * np.cos(ph[flat]); ny[flat] = st[flat] * np.sin(ph[flat]); nz[flat] = np.sign(uz[flat]) * ct[flat]
    d = np.c_[nx, ny, nz]; return d / np.linalg.norm(d, axis=1, keepdims=True)

def fresnel(ci, n1, n2):
    s = n1 / n2 * np.sqrt(np.clip(1 - ci * ci, 0, 1)); tir = s >= 1; ct = np.sqrt(np.clip(1 - s * s, 0, 1))
    rs = ((n1 * ci - n2 * ct) / (n1 * ci + n2 * ct + 1e-12)) ** 2; rp = ((n1 * ct - n2 * ci) / (n1 * ct + n2 * ci + 1e-12)) ** 2
    R = 0.5 * (rs + rp); R[tir] = 1.0; return R

# ---------- 形 ----------
def face_geom(wl):
    L = P["face"]["layers"]; mus = np.array([musp(k, wl) / (1 - g) for _, _, _, k in L])
    def region(p):
        z = p[:, 2]; r = np.zeros(len(p), int)
        for i, (_, z0, z1, _) in enumerate(L): r[(z >= z0) & (z < z1)] = i
        return r
    def exit_(p, d):  # 表面 z<0 から出る、底 z>zmax で消える
        out = p[:, 2] < 0; kill = p[:, 2] > L[-1][2]; return out, kill, np.array([0, 0, -1.0])
    names = [n for n, *_ in L]; return mus, region, names

F = P["finger"]
def finger_geom(wl):
    names = ["epidermis", "dermis", "subcutis", "bone", "artery", "art_ring"]
    mus = np.array([musp("skin", wl), musp("skin", wl), musp("fat", wl), musp("bone", wl), musp("blood", wl), musp("fat", wl)]) / (1 - g)
    R = F["R"]; bx, bz, br = F["bone"]; A = np.array(F["arteries"])
    def region(p):
        x, z = p[:, 0], p[:, 2]; rr = np.hypot(x, z); r = np.full(len(p), 2)
        r[rr > R - F["epi"] - F["derm"]] = 1; r[rr > R - F["epi"]] = 0
        r[np.hypot(x - bx, z - bz) < br] = 3
        for ax, az in A:
            d = np.hypot(x - ax, z - az); r[(d >= F["art_r"]) & (d < F["art_ring"])] = 5; r[d < F["art_r"]] = 4
        return r
    return mus, region, names

def run(kind, wl, N, keep_paths=300, cap=250.0, all_traces=False):
    mus, region, names = (face_geom if kind == "face" else finger_geom)(wl); mx = mus.max()
    if kind == "face":
        pos = np.zeros((N, 3)); pos[:, 2] = 1e-6; d = np.tile([0, 0, 1.0], (N, 1))
    else:
        pos = np.zeros((N, 3)); pos[:, 2] = F["R"] - 1e-6; d = np.tile([0, 0, -1.0], (N, 1))
    idx = np.arange(N); L = np.zeros((N, len(names))); tot = np.zeros(N); maxdepth = np.zeros(N)
    det = np.zeros(N, bool); exitp = np.zeros((N, 3)); trace = {i: [pos[i].copy()] for i in range(keep_paths)}
    alive = np.ones(N, bool); it = 0
    while alive.any():
        it += 1; a = np.where(alive)[0]; p = pos[a]; dd = d[a]
        s = -np.log(rng.random(len(a))) / mx; q = p + dd * s[:, None]
        # 外へ出るか
        if kind == "face":
            out = q[:, 2] < 0; kill = q[:, 2] > P["face"]["layers"][-1][2]
            nrm = np.tile([0, 0, -1.0], (len(a), 1))
        else:
            rr = np.hypot(q[:, 0], q[:, 2]); out = rr > F["R"]; kill = np.zeros(len(a), bool)
            nrm = np.c_[q[:, 0], np.zeros(len(a)), q[:, 2]] / np.maximum(rr, 1e-9)[:, None]
        ci = np.clip(np.sum(dd * nrm, 1), 0, 1); Rf = fresnel(ci, NT, 1.0)
        refl = out & (rng.random(len(a)) < Rf); esc = out & ~refl
        # 反射：その場で向きを返す（面の位置へは戻さない、小さな近似）
        dd[refl] = dd[refl] - 2 * np.sum(dd[refl] * nrm[refl], 1)[:, None] * nrm[refl]
        q[refl] = p[refl]
        reg = region(q); stay = ~out
        L[a[stay], reg[stay]] += s[stay]; tot[a] += np.where(stay, s, 0)
        if kind == "face": maxdepth[a] = np.maximum(maxdepth[a], q[:, 2])
        else: maxdepth[a] = np.maximum(maxdepth[a], F["R"] - np.hypot(q[:, 0], q[:, 2]))
        real = stay & (rng.random(len(a)) < mus[reg] / mx)
        if real.any(): dd[real] = hg(dd[real], g)
        pos[a] = np.where(esc[:, None], p + dd * 0, q); d[a] = dd
        exitp[a[esc]] = q[esc]
        for j in np.where(a < keep_paths)[0]:
            if (stay[j] and real[j]) or esc[j]: trace[a[j]].append(q[j].copy())
        alive[a[esc | kill]] = False; alive[a[tot[a] > cap]] = False
        if kind == "face": det[a[esc]] = True
        else:
            e = a[esc]; ang = np.degrees(np.arctan2(exitp[e, 0], -exitp[e, 2]))
            det[e[(np.abs(ang) < F["pd_half_angle_deg"]) & (np.abs(exitp[e, 1]) < F["pd_half_len"])]] = True
    if all_traces:
        escd = np.linalg.norm(exitp, axis=1) > 0
        return [(np.array(trace[i]), bool(det[i]), bool(escd[i])) for i in range(keep_paths)]
    return dict(names=names, L=L[det], tot=tot[det], depth=maxdepth[det], det=int(det.sum()), N=N, exitp=exitp[det],
                traces=[np.array(trace[i]) for i in range(keep_paths) if det[i]], iters=it)

if __name__ == "__main__":
    kind = sys.argv[1]; out = {}
    for wl in P[kind]["wl"]:
        t = time.time(); r = run(kind, wl, P[kind]["N"], keep_paths=300 if kind == "face" else 3000)
        np.savez_compressed(f"mc_{kind}_{wl}.npz", L=r["L"], tot=r["tot"], depth=r["depth"], exitp=r["exitp"], N=r["N"],
                            **{f"tr{i}": tr for i, tr in enumerate(r["traces"][:80])})
        print(kind, wl, "detected", r["det"], "/", r["N"], "mean path", r["tot"].mean().round(2), "traces", len(r["traces"]), "iters", r["iters"], f"{time.time()-t:.0f}s", flush=True)
