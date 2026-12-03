# 元：/mnt/project-files/famous-papers/signal/make_figs.py L160-341（FFT の計測と図 33）（2026-12-03 に写した切り出し。元が正。単体では動かない所がある）
R["k10_fc"] = {"fmax": FMAX, "nyquist_rate": 2 * FMAX, "n_sines": 12, "seed": 1949, "t_samples": [-T_HALF, T_HALF], "t_eval": [-T_EVAL, T_EVAL],
               "rmse_fs7.0": float(rm[i_lo]), "rmse_fs8.0": float(rm[i_hi]), "rmse_fs10.0": float(rm[i_10]),
               "rmse_max_above": float(rm[fs_grid > 2 * FMAX].max()),
               "rmse_min_below": float(rm[fs_grid < 2 * FMAX].min()),
               "alias_f0": f0, "alias_fs": fsA, "alias_peak_Hz": alias_peak}

# ════════════════ k=11 Cooley & Tukey 1965：FFT ════════════════


def dft_naive(x, chunk=512):
    """定義どおりの DFT：X[k] = Σ x[n] e^{−2πikn/N}。行列を行のまとまりごとに作って掛ける（掛け算 N² 回）。"""
    N = len(x); n = np.arange(N); X = np.empty(N, complex)
    for a in range(0, N, chunk):
        k = np.arange(a, min(N, a + chunk))
        X[a:a + len(k)] = (np.exp(-2j * np.pi * np.outer(k, n) / N) * x[None, :]).sum(1)
    return X


def fft_r2(x):
    """自作の基数 2 の FFT（時間間引き）。入力をビット反転の順に並べ、log2 N 段のバタフライを numpy で 1 段ずつ回す。"""
    x = np.asarray(x, complex); N = len(x); L = N.bit_length() - 1
    assert 1 << L == N, "N は 2 のべき"
    rev = np.zeros(N, int)
    for b in range(L):
        rev |= ((np.arange(N) >> b) & 1) << (L - 1 - b)
    X = x[rev]
    size = 2
    while size <= N:
        h = size // 2; w = np.exp(-2j * np.pi * np.arange(h) / size)
        Y = X.reshape(-1, size); e = Y[:, :h]; o = Y[:, h:] * w
        X = np.concatenate([e + o, e - o], axis=1).ravel()
        size *= 2
    return X


def bench(f, x, budget=0.3):
    f(x); t0 = time.perf_counter(); f(x); one = time.perf_counter() - t0
    loops = max(1, int(budget / max(one, 1e-7) / 5)); best = one
    for _ in range(5):
        t0 = time.perf_counter()
        for _ in range(loops): f(x)
        best = min(best, (time.perf_counter() - t0) / loops)
    return best


rng = np.random.default_rng(1965)
Ns = [2 ** p for p in range(4, 21)]
N_naive_max = 2 ** 13
if NO_TIMING and "k11_fc" in old:
    T = old["k11_fc"]["times"]
else:
    T = {"naive": {}, "own": {}, "numpy": {}}
    for N in Ns:
        x = rng.standard_normal(N) + 1j * rng.standard_normal(N)
        if N <= N_naive_max: T["naive"][N] = bench(dft_naive, x)
        T["own"][N] = bench(fft_r2, x); T["numpy"][N] = bench(np.fft.fft, x)
        print(f"N={N:>8}  naive={T['naive'].get(N, float('nan')):.3e}  own={T['own'][N]:.3e}  numpy={T['numpy'][N]:.3e}", flush=True)
T = {k: {int(n): v for n, v in d.items()} for k, d in T.items()}
# 結果が同じか：numpy.fft との相対誤差（最大の差 / 最大の大きさ）
E = {"naive": {}, "own": {}}
rng_e = np.random.default_rng(1965)
for N in Ns:
    x = rng_e.standard_normal(N) + 1j * rng_e.standard_normal(N); ref = np.fft.fft(x); s = np.abs(ref).max()
    E["own"][N] = float(np.abs(fft_r2(x) - ref).max() / s)
    if N <= N_naive_max: E["naive"][N] = float(np.abs(dft_naive(x) - ref).max() / s)

# ── 図 31（概念図）：N = 8 の DFT は 64 回、FFT は 3 段 × 4 個のバタフライ ──
fig, ax = plt.subplots(figsize=(8.0, 3.7)); ax.axis("off"); ax.set_xlim(0, 16); ax.set_ylim(0, 7.4)
ax.text(.4, 7.15, "A　そのまま計算する DFT：8 × 8 = 64 回の掛け算", fontsize=9.8, color=INK, fontweight="bold", va="top")
for i in range(8):
    for j in range(8):
        ax.add_patch(plt.Circle((1.0 + j * .62, 5.8 - i * .62), .17, color=AUX, alpha=.85))
ax.text(3.2, .7, "入力 x[0]〜x[7]  →", ha="center", fontsize=8.5, color=MUTE)
ax.text(.55, 3.6, "出力 X[0]〜X[7]", rotation=90, ha="center", va="center", fontsize=8.5, color=MUTE)
ax.text(8.6, 7.15, "B　FFT：3 段 × 4 個のバタフライ", fontsize=9.8, color=INK, fontweight="bold", va="top")
for s in range(3):
    x0 = 9.3 + s * 2.2
    for b in range(4):
        y = 5.8 - b * 1.3
        ax.plot([x0, x0 + 1.2], [y, y - .55], color=INK, lw=1.0); ax.plot([x0, x0 + 1.2], [y - .55, y], color=INK, lw=1.0)
        ax.plot([x0, x0 + 1.2], [y, y], color=GRAY, lw=.6); ax.plot([x0, x0 + 1.2], [y - .55, y - .55], color=GRAY, lw=.6)
        for yy in (y, y - .55):
            ax.add_patch(plt.Circle((x0, yy), .09, color=INK)); ax.add_patch(plt.Circle((x0 + 1.2, yy), .09, color=INK))
        ax.add_patch(plt.Circle((x0 + .6, y - .275), .14, color=EST if (s, b) == (0, 0) else FIT, zorder=4))
    ax.text(x0 + .6, .7, f"{s + 1} 段目", ha="center", fontsize=8.5, color=MUTE)
ax.plot([8.1, 8.1], [.6, 6.6], color=LIGHT, lw=1.2)
dp.finish(fig, "N = 8 の DFT とバタフライの数の比較（概念図）", no=31)
save(fig, "k11_fa")

# ── 図 32：8 点の基数 2 の FFT（時間間引き）のバタフライ ──
fig, ax = plt.subplots(figsize=(8.4, 4.8)); ax.axis("off"); ax.set_xlim(-1.4, 10.6); ax.set_ylim(-1.3, 8.3)
order = [0, 4, 2, 6, 1, 5, 3, 7]
X0, DX = 0.6, 2.8
ys = [7 - i for i in range(8)]
SUB = str.maketrans("0123456789", "₀₁₂₃₄₅₆₇₈₉")
for i in range(8):
    ax.text(X0 - .25, ys[i], f"x{order[i]}".translate(SUB), ha="right", va="center", fontsize=11, color=INK)
    ax.text(X0 + 3 * DX + .25, ys[i], f"X{i}".translate(SUB), ha="left", va="center", fontsize=11, color=INK)
for s in range(3):
    span = 2 ** s; size = 2 * span; xa, xb = X0 + s * DX, X0 + (s + 1) * DX
    for i in range(8):
        hi = (i % size) < span; j = i + span if hi else i - span
        ax.plot([xa, xb], [ys[i], ys[i]], color=GRAY, lw=.8, zorder=1)
        hl = (s == 2 and i in (0, 4))
        ax.plot([xa, xb], [ys[i], ys[j]], color=EST if hl else INK, lw=1.6 if hl else .9, zorder=2)
        if not hi:
            k = (i % size - span) * (8 // size)
            ax.text(xa + .35, ys[i] - .12, f"×W{k}".translate(str.maketrans("0123", "⁰¹²³")) if k else "", ha="left", va="top", fontsize=8.5, color=MUTE)
            ax.text(xb - .15, ys[i] + .1, "−", ha="right", va="bottom", fontsize=10, color=INK)
    for i in range(8):
        ax.add_patch(plt.Circle((xa, ys[i]), .07, color=INK, zorder=3))
        ax.add_patch(plt.Circle((xb, ys[i]), .07, color=INK, zorder=3))
    ax.text((xa + xb) / 2, -1.0, f"{s + 1} 段目：{size} 点の DFT を作る", ha="center", fontsize=9, color=MUTE)
ax.text(X0 - .25, 7.9, "入力（ビット反転の順）", ha="right", fontsize=9, color=MUTE)
ax.text(X0 + 3 * DX + .2, 7.9, "出力", ha="left", fontsize=9, color=MUTE)
ax.text(X0 + 3 * DX + 1.5, 3.0, "W = e^(−2πi/8)\n橙は 1 組の\nバタフライ：\nX₀ = a + W⁰b\nX₄ = a − W⁰b", ha="center", va="center", fontsize=8.8, color=INK, linespacing=1.5)
dp.finish(fig, "8 点の基数 2 の FFT（時間間引き）のバタフライ", no=32)
save(fig, "k11_fb")

# ── 図 33：計算時間の実測（両対数）と numpy.fft との誤差 ──
fig, axs = plt.subplots(1, 2, figsize=(9.6, 3.9), gridspec_kw=dict(width_ratios=[1.35, 1]))
ax = axs[0]
nN = np.array(sorted(T["naive"])); nO = np.array(sorted(T["own"]))
tN = np.array([T["naive"][n] for n in nN]); tO = np.array([T["own"][n] for n in nO]); tP = np.array([T["numpy"][n] for n in nO])
ax.plot(nN, tN, color=AUX, lw=dp.LW_DATA, marker="s", ms=4, label="定義どおりの DFT")
ax.plot(nO, tO, color=EST, lw=dp.LW_DATA, marker="o", ms=4, label="自作の基数 2 の FFT")
ax.plot(nO, tP, color=INK, lw=dp.LW_DATA, marker="^", ms=4, label="numpy.fft")
# 傾きの目安（2 点の直線）：N² と N log2 N を、それぞれ定義どおりの DFT・自作 FFT の最大の N に合わせる
n_ref = np.array([nO[0], nO[-1]], float)
a2 = tN[-1] / nN[-1] ** 2; a1 = tO[-1] / (nO[-1] * np.log2(nO[-1]))
ax.plot(n_ref, a2 * n_ref ** 2, color=BASE, ls=dp.BASE_LS, lw=1.3, label="N² の傾き")
ax.plot(n_ref, a1 * n_ref * np.log2(n_ref) * 0.25, color=BASE, ls=(0, (6, 3)), lw=1.1, label="N log₂N の傾き")
ax.set_xscale("log", base=2); ax.set_yscale("log")
ally = np.r_[tN, tO, tP]
ax.set_ylim(ally.min() / 5, ally.max() * 1.6); ax.set_xlim(nO[0] / 1.3, nO[-1] * 1.3)
ax.set(xlabel="データの長さ N [点]"); dp.ylabel_top(ax, "計算時間 [s]（1 回あたり、5 回の最小）")
ax.legend(loc="lower left", bbox_to_anchor=(0.05, 1.12), ncol=3, fontsize=8.3, borderaxespad=0, handlelength=2.4, columnspacing=1.0)
dp.panel_label(ax, "A", "")
ax = axs[1]
eN = np.array([E["naive"][n] for n in nN]); eO = np.array([E["own"][n] for n in nO])
ax.plot(nN, eN, color=AUX, lw=dp.LW_DATA, marker="s", ms=4, label="定義どおりの DFT")
ax.plot(nO, eO, color=EST, lw=dp.LW_DATA, marker="o", ms=4, label="自作の FFT")
eps = np.finfo(float).eps
ax.axhline(eps, color=MUTE, lw=dp.LW_ZERO, ls=dp.BASE_LS)
ax.text(nO[-1], eps * 1.3, "倍精度の丸めの幅 2.2×10⁻¹⁶", ha="right", va="bottom", fontsize=8.3, color=MUTE)
ax.set_xscale("log", base=2); ax.set_yscale("log")
alle = np.r_[eN, eO]; ax.set_ylim(min(alle.min(), eps) / 5, alle.max() * 1.6); ax.set_xlim(nO[0] / 1.3, nO[-1] * 1.3)
ax.legend(loc="lower left", bbox_to_anchor=(0.07, 1.12), ncol=2, fontsize=8.3, borderaxespad=0, handlelength=2.4)
ax.set(xlabel="データの長さ N [点]"); dp.ylabel_top(ax, "numpy.fft との相対誤差 [−]")
dp.panel_label(ax, "B", "")
dp.finish(fig, "DFT と FFT の計算時間の実測、numpy.fft との相対誤差", no=33)
save(fig, "k11_fc")


def slope(n, t, lo):
    m = n >= lo; return float(np.polyfit(np.log2(n[m]), np.log2(t[m]), 1)[0])


R["k11_fc"] = {"times": {k: {str(n): v for n, v in d.items()} for k, d in T.items()}, "errors": {k: {str(n): v for n, v in d.items()} for k, d in E.items()},
               "slope_naive_N>=2^9": slope(nN, tN, 2 ** 9), "slope_own_N>=2^12": slope(nO, tO, 2 ** 12), "slope_numpy_N>=2^12": slope(nO, tP, 2 ** 12),
               "speedup_own_vs_naive_at_8192": T["naive"][8192] / T["own"][8192], "speedup_numpy_vs_naive_at_8192": T["naive"][8192] / T["numpy"][8192],
               "max_err_own": max(E["own"].values()), "max_err_naive": max(E["naive"].values()),
               "ops_N8": {"dft_mult": 64, "butterflies": 12}, "ops_N1024": {"dft_mult": 1024 ** 2, "fft_mult": 1024 // 2 * 10},
               "env": {"python": platform.python_version(), "numpy": np.__version__, "cpu": platform.processor() or platform.machine(), "seed": 1965}}
(OUT / "results.json").write_text(json.dumps(R, ensure_ascii=False, indent=1))

# ── 入口の挿絵（SVG → PNG、2 倍）──
SHOOT = r"""
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });
  for (const f of process.argv.slice(2)) { const svg = fs.readFileSync(f, 'utf8');
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.locator('svg').first().screenshot({ path: f.replace(/\.svg$/, '.png'), omitBackground: true }); }
  await b.close(); })();
"""
svgs = []  # 入口の絵は 3D（s1_3d/）で作る決まり（2026-12-02）。手描きの SVG から撮り直さない
if svgs:
    js = OUT.parent / ".shoot_svg.js"; js.write_text(SHOOT)
    subprocess.run(["node", str(js), *svgs], check=True, env={**os.environ, "NODE_PATH": "/opt/node22/lib/node_modules"})
    js.unlink()
print(json.dumps({k: v for k, v in R.items() if k != "k11_fc"}, ensure_ascii=False, indent=1))
print({k: v for k, v in R["k11_fc"].items() if k not in ("times", "errors")})
