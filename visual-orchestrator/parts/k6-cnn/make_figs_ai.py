"""機械学習・AI 分野（k=6 LeCun et al. 1998、k=7 Vaswani et al. 2017）の図をすべて作り直す。
使い方：python3 make_figs.py [出力先 img/]   （既定は このファイルの隣の img/）
- 図 a・b（概念図・手順の図）は matplotlib で描く。図 c（再現）は kit/dataplots の作法で描き、save() の注意を 0 にする。
- 学習は jax（CPU）。乱数の種はすべて固定（下の SEEDS）。数値は img/results.json に書く。
- 入口の挿絵（k6_s1.svg・k7_s1.svg）は手書きの SVG。PNG は playwright で撮る（このスクリプトの最後で node を呼ぶ）。
"""
import json
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "img"
OUT.mkdir(parents=True, exist_ok=True)
KIT = Path("/mnt/project-files/skill-fixes/work/visual-orchestrator/kit")
sys.path.insert(0, str(KIT / "dataplots"))
import dataplots as dp  # noqa: E402

plt = dp.setup()
import jax  # noqa: E402
import jax.numpy as jnp  # noqa: E402
from matplotlib import patches  # noqa: E402
from matplotlib.colors import LinearSegmentedColormap  # noqa: E402
from sklearn.datasets import load_digits  # noqa: E402
from sklearn.model_selection import train_test_split  # noqa: E402

INK, GRAY, ORG, BLUE, GREEN, LIGHT = "#18212d", "#5b6370", "#c8571b", "#1f4e8c", "#0f7b6c", "#e9edf3"
DIV = LinearSegmentedColormap.from_list("bwo", [BLUE, "#ffffff", ORG])
GRAYS = LinearSegmentedColormap.from_list("w2k", ["#ffffff", INK])
SEEDS = [0, 1, 2, 3, 4]
R = {"jax": jax.__version__}


def save_concept(fig, stem, caption, no):
    """概念図・手順の図：図の下に「図 N　題」を置き、PNG（幅 1600px 以上）と SVG で保存する。"""
    dp.finish(fig, caption=caption, no=no)
    fig.savefig(OUT / f"{stem}.svg", facecolor="white")
    fig.savefig(OUT / f"{stem}.png", dpi=240, facecolor="white")
    plt.close(fig)


def adam(params, grads, st, lr, t, b1=.9, b2=.999, eps=1e-8):
    m = jax.tree_util.tree_map(lambda m, g: b1 * m + (1 - b1) * g, st[0], grads)
    v = jax.tree_util.tree_map(lambda v, g: b2 * v + (1 - b2) * g * g, st[1], grads)
    p = jax.tree_util.tree_map(lambda p, m, v: p - lr * (m / (1 - b1 ** t)) / (jnp.sqrt(v / (1 - b2 ** t)) + eps), params, m, v)
    return p, (m, v)


def zeros_like(p):
    z = jax.tree_util.tree_map(jnp.zeros_like, p)
    return (z, jax.tree_util.tree_map(jnp.zeros_like, p))


def nparams(p):
    return int(sum(x.size for x in jax.tree_util.tree_leaves(p)))


# ════════════════════ k=6 LeCun et al. 1998：畳み込みネットと全結合ネット ════════════════════
D = load_digits()
X = (D.images / 16.0).astype(np.float32)  # 8×8、0〜1
Y = D.target.astype(np.int32)
Xpool, Xte, Ypool, Yte = train_test_split(X, Y, test_size=597, stratify=Y, random_state=0)
R["k6_split"] = {"pool": len(Xpool), "test": len(Xte), "total": len(X)}
NTRAIN = [50, 100, 200, 400, 800, 1200]
EPOCH_STEPS = 600  # 全データの一括（full batch）で 600 歩の Adam


def conv(x, w, b):  # x: (N,H,W,C)  w: (kh,kw,Cin,Cout)  same 埋め
    y = jax.lax.conv_general_dilated(x, w, (1, 1), "SAME", dimension_numbers=("NHWC", "HWIO", "NHWC"))
    return y + b


def pool2(x):
    n, h, w, c = x.shape
    return x.reshape(n, h // 2, 2, w // 2, 2, c).mean(axis=(2, 4))


def cnn_init(key, c1=6, c2=12):
    k1, k2, k3 = jax.random.split(key, 3)
    he = lambda k, s, fan: jax.random.normal(k, s) * np.sqrt(2.0 / fan)
    return {"w1": he(k1, (3, 3, 1, c1), 9), "b1": jnp.zeros(c1), "w2": he(k2, (3, 3, c1, c2), 9 * c1), "b2": jnp.zeros(c2),
            "w3": he(k3, (2 * 2 * c2, 10), 4 * c2), "b3": jnp.zeros(10)}


def cnn_maps(p, x):
    h1 = jnp.tanh(conv(x[..., None], p["w1"], p["b1"]))  # 8×8×6
    h2 = jnp.tanh(conv(pool2(h1), p["w2"], p["b2"]))     # 4×4×12
    return h1, pool2(h2)                                  # 2×2×12


def cnn_apply(p, x):
    _, h = cnn_maps(p, x)
    return h.reshape(len(x), -1) @ p["w3"] + p["b3"]


def mlp_init(key, hid=16):
    k1, k2 = jax.random.split(key)
    return {"w1": jax.random.normal(k1, (64, hid)) * np.sqrt(2 / 64), "b1": jnp.zeros(hid),
            "w2": jax.random.normal(k2, (hid, 10)) * np.sqrt(2 / hid), "b2": jnp.zeros(10)}


def mlp_apply(p, x):
    return jnp.tanh(x.reshape(len(x), -1) @ p["w1"] + p["b1"]) @ p["w2"] + p["b2"]


def make_trainer(apply):
    def loss(p, x, y):
        lg = apply(p, x)
        return -jnp.mean(jax.nn.log_softmax(lg)[jnp.arange(len(y)), y]) + 1e-4 * sum(jnp.sum(w ** 2) for k, w in p.items() if k.startswith("w"))

    @jax.jit
    def step(p, st, t, x, y):
        g = jax.grad(loss)(p, x, y)
        return adam(p, g, st, 1e-2, t)

    @jax.jit
    def err(p, x, y):
        return jnp.mean(jnp.argmax(apply(p, x), -1) != y)
    return step, err


cnn_step, cnn_err = make_trainer(cnn_apply)
mlp_step, mlp_err = make_trainer(mlp_apply)


def train(init, step, errf, key, x, y, curve=False):
    p = init(key); st = zeros_like(p); hist = []
    x, y = jnp.asarray(x), jnp.asarray(y)
    for t in range(1, EPOCH_STEPS + 1):
        p, st = step(p, st, t, x, y)
        if curve and (t % 20 == 0 or t == 1):
            hist.append((t, float(errf(p, jnp.asarray(Xte), jnp.asarray(Yte)))))
    return p, hist


t0 = time.time()
R["k6_params"] = {"cnn": nparams(cnn_init(jax.random.PRNGKey(0))), "mlp": nparams(mlp_init(jax.random.PRNGKey(0)))}
err_tab = {"cnn": np.zeros((len(SEEDS), len(NTRAIN))), "mlp": np.zeros((len(SEEDS), len(NTRAIN)))}
shift_tab = {"cnn": [], "mlp": []}


def shift1(x, dx):  # 1 画素ずらす（端は 0 で埋める）
    return np.roll(x, dx, axis=2) * (np.arange(8)[None, None, :] != (0 if dx > 0 else 7))


for i, s in enumerate(SEEDS):
    rng = np.random.default_rng(100 + s)
    perm = rng.permutation(len(Xpool))
    for j, n in enumerate(NTRAIN):
        idx = perm[:n]
        key = jax.random.PRNGKey(s)
        pc, _ = train(cnn_init, cnn_step, cnn_err, key, Xpool[idx], Ypool[idx])
        pm, _ = train(mlp_init, mlp_step, mlp_err, key, Xpool[idx], Ypool[idx])
        err_tab["cnn"][i, j] = float(cnn_err(pc, Xte, Yte))
        err_tab["mlp"][i, j] = float(mlp_err(pm, Xte, Yte))
        if n == NTRAIN[-1]:
            xs = np.concatenate([shift1(Xte, 1), shift1(Xte, -1)]); ys = np.concatenate([Yte, Yte])
            shift_tab["cnn"].append(float(cnn_err(pc, xs, ys))); shift_tab["mlp"].append(float(mlp_err(pm, xs, ys)))
            if s == SEEDS[0]:
                p_show = pc
R["k6_seconds"] = round(time.time() - t0, 1)
R["k6_err"] = {m: {"n": NTRAIN, "mean_pct": (100 * err_tab[m].mean(0)).round(2).tolist(), "sd_pct": (100 * err_tab[m].std(0, ddof=1)).round(2).tolist()}
               for m in err_tab}
R["k6_shift_err"] = {m: {"mean_pct": round(100 * float(np.mean(v)), 2), "sd_pct": round(100 * float(np.std(v, ddof=1)), 2)} for m, v in shift_tab.items()}
print("k6", json.dumps(R["k6_err"]), R["k6_shift_err"], R["k6_params"], R["k6_seconds"], "s", flush=True)

# ── 図 18（k6_fc）：A 訓練の枚数と誤り率　B 1 画素ずらしたテスト画像の誤り率 ──
fig, (ax, bx) = plt.subplots(1, 2, figsize=(8.6, 3.4), gridspec_kw={"width_ratios": [1.5, 1]})
LAB = {"mlp": "全結合ネット", "cnn": "畳み込みネット"}
for m, col, mk in (("mlp", INK, "s"), ("cnn", dp.EST, "o")):
    mu, sd = 100 * err_tab[m].mean(0), 100 * err_tab[m].std(0, ddof=1)
    ax.errorbar(NTRAIN, mu, yerr=sd, color=col, marker=mk, ms=5, lw=dp.LW_DATA, capsize=3, label=LAB[m])
ax.set_xscale("log"); ax.set_xticks(NTRAIN); ax.set_xticklabels([str(n) for n in NTRAIN]); ax.minorticks_off()
ax.set_xlabel("訓練に使った画像 [枚]")
dp.fit23(ax, np.r_[100 * err_tab["mlp"].mean(0), 100 * err_tab["cnn"].mean(0)])
lo, hi = ax.get_ylim(); ax.set_ylim(max(0, lo), hi)
dp.ylabel_top(ax, "テストの誤り率 [%]"); dp.legend_top(ax, ncol=1); dp.panel_label(ax, "A")
w = dp.bar_width(); xg = np.arange(2)
for k, (m, col) in enumerate((("mlp", INK), ("cnn", dp.EST))):
    vals = [100 * err_tab[m][:, -1], 100 * np.array(shift_tab[m])]
    mu = [v.mean() for v in vals]; sd = [v.std(ddof=1) for v in vals]
    bx.bar(xg + (k - .5) * w / 2, mu, w / 2, yerr=sd, color=col, capsize=3, error_kw=dict(lw=1, ecolor=GRAY), label=LAB[m])
    for xx, mm, ss in zip(xg + (k - .5) * w / 2, mu, sd):
        bx.text(xx, mm + ss + 1.5, dp.fmt(mm), ha="center", va="bottom", fontsize=8.5, color=INK)
bx.set_xticks(xg); bx.set_xticklabels(["そのまま", "1 画素ずらす"]); bx.set_xlabel("テスト画像（訓練 1,200 枚）[条件]")
bx.set_ylim(0, 70); dp.ylabel_top(bx, "テストの誤り率 [%]"); dp.panel_label(bx, "B")
dp.finish(fig, caption="8×8 の手書き数字のテスト誤り率と訓練の枚数・位置のずれ", no=18)
dp.save(fig, OUT / "k6_fc")

# ── 図 17（k6_fb）：学習した 3×3 のフィルタと特徴マップ ──
w1 = np.asarray(p_show["w1"])[:, :, 0, :]  # 3×3×6
ex = int(np.where(Yte == 0)[0][0]); img = Xte[ex]
h1, _ = cnn_maps(p_show, jnp.asarray(img[None]))
h1 = np.asarray(h1)[0]
fig = plt.figure(figsize=(8.6, 3.6))
axi = fig.add_axes([0.02, 0.29, 0.2, 0.56]); axi.imshow(img, cmap=GRAYS, vmin=0, vmax=1); axi.set_xticks([]); axi.set_yticks([])
for sp in axi.spines.values(): sp.set_visible(True); sp.set_color(GRAY); sp.set_linewidth(.8)
axi.text(0.5, -0.1, "入力 8×8 画素", transform=axi.transAxes, ha="center", va="top", fontsize=10, color=INK)
# 入力の上にフィルタの窓（3×3）を示す
axi.add_patch(patches.Rectangle((1.5, 1.5), 3, 3, fill=False, ec=ORG, lw=2.2))
vmax = np.abs(w1).max()
for k in range(6):
    r, c = divmod(k, 3)
    a = fig.add_axes([0.30 + c * 0.075, 0.62 - r * 0.31, 0.06, 0.21])
    a.imshow(w1[:, :, k], cmap=DIV, vmin=-vmax, vmax=vmax); a.set_xticks([]); a.set_yticks([])
    for sp in a.spines.values(): sp.set_visible(True); sp.set_color(ORG if k == 0 else GRAY); sp.set_linewidth(1.6 if k == 0 else .6)
    a.text(0.5, 1.04, f"{k + 1}", transform=a.transAxes, ha="center", va="bottom", fontsize=9, color=GRAY)
    b = fig.add_axes([0.62 + c * 0.12, 0.60 - r * 0.31, 0.1, 0.25])
    b.imshow(h1[:, :, k], cmap=DIV, vmin=-1, vmax=1); b.set_xticks([]); b.set_yticks([])
    for sp in b.spines.values(): sp.set_visible(True); sp.set_color(GRAY); sp.set_linewidth(.6)
fig.text(0.375, 0.12, "学習した 3×3 のフィルタ 6 枚\n（同じ重みを全位置で共有）", ha="center", va="bottom", fontsize=10, color=INK)
fig.text(0.80, 0.18, "特徴マップ 6 枚（8×8）", ha="center", va="bottom", fontsize=10, color=INK)
for x0, x1 in ((0.235, 0.285), (0.545, 0.605)):
    fig.add_artist(patches.FancyArrowPatch((x0, 0.57), (x1, 0.57), transform=fig.transFigure, arrowstyle="-|>", mutation_scale=16, color=INK, lw=1.4))
fig.text(0.575, 0.61, "なぞる", ha="center", va="bottom", fontsize=9.5, color=GRAY)
fig.text(0.62, 0.90, "青＝負、白＝0、橙＝正", ha="left", va="bottom", fontsize=9, color=GRAY)
save_concept(fig, "k6_fb", "学習後の第 1 層のフィルタと数字「0」の特徴マップ", 17)
R["k6_fb_example_index"] = ex

# ── 図 16（k6_fa）：全結合と畳み込みの見方の違い（概念図） ──
fig, axs = plt.subplots(1, 2, figsize=(8.6, 3.0))
for a in axs: a.set_xlim(0, 10); a.set_ylim(0, 5.3); a.axis("off"); a.set_aspect("equal")
sample = Xte[int(np.where(Yte == 7)[0][0])]


def draw_img(a, x0, y0, s, im, hl=None):
    for i in range(8):
        for j in range(8):
            v = im[i, j]
            a.add_patch(patches.Rectangle((x0 + j * s, y0 + (7 - i) * s), s, s, fc=GRAYS(v), ec=LIGHT, lw=.4))
    a.add_patch(patches.Rectangle((x0, y0), 8 * s, 8 * s, fill=False, ec=GRAY, lw=.8))
    if hl is not None:
        i, j = hl; a.add_patch(patches.Rectangle((x0 + j * s, y0 + (7 - i - 2) * s), 3 * s, 3 * s, fill=False, ec=ORG, lw=2))


# 左：全結合。画素の 1 つ 1 つに別の重み
a = axs[0]; s = 0.42
draw_img(a, 0.3, 1.6, s, sample)
for k, yy in enumerate(np.linspace(1.4, 5.0, 5)):
    a.add_patch(patches.Circle((8.4, yy), 0.28, fc="white", ec=INK, lw=1.2))
rng = np.random.default_rng(3)
for _ in range(60):
    i, j = rng.integers(0, 8, 2); yy = np.linspace(1.4, 5.0, 5)[rng.integers(0, 5)]
    a.plot([0.3 + (j + .5) * s, 8.12], [1.6 + (7 - i + .5) * s, yy], color=GRAY, lw=.4, alpha=.6)
a.text(5, 0.55, "全結合：64 画素それぞれに別の重み\n位置がずれると別の入力に見える", ha="center", va="center", fontsize=9.5, color=INK)
a.text(0.0, 5.1, "A", fontsize=12, fontweight="bold", color=INK)
# 右：畳み込み。小さな窓（同じ重み）をずらしてなぞる
a = axs[1]
draw_img(a, 0.3, 1.6, s, sample, hl=(1, 1))
for (i, j) in ((1, 4), (4, 2)):
    a.add_patch(patches.Rectangle((0.3 + j * s, 1.6 + (7 - i - 2) * s), 3 * s, 3 * s, fill=False, ec=ORG, lw=1.2, ls=(0, (3, 2))))
for i in range(3):
    for j in range(3):
        a.add_patch(patches.Rectangle((5.0 + j * 0.5, 3.4 + (2 - i) * 0.5), .5, .5, fc="#f6dccd" if (i + j) % 2 else "#fbeee6", ec=ORG, lw=1))
a.text(5.75, 3.1, "3×3 の窓（重み 9 個）", ha="center", va="top", fontsize=9, color=INK)
fm7 = np.asarray(cnn_maps(p_show, jnp.asarray(sample[None]))[0])[0, :, :, 0]
draw_img(a, 7.6, 2.4, 0.26, (fm7 - fm7.min()) / (np.ptp(fm7) + 1e-9))
a.annotate("", xy=(7.5, 3.45), xytext=(6.6, 4.1), arrowprops=dict(arrowstyle="-|>", color=INK, lw=1.2))
a.text(8.65, 2.15, "特徴マップ", ha="center", va="top", fontsize=9, color=INK)
a.text(5, 0.55, "畳み込み：同じ小さな窓を全位置でなぞる\n形がどこにあっても同じ反応", ha="center", va="center", fontsize=9.5, color=INK)
a.text(0.0, 5.1, "B", fontsize=12, fontweight="bold", color=INK)
save_concept(fig, "k6_fa", "全結合と畳み込みの画像の見方の違い", 16)


# ════════════════════ k=7 Vaswani et al. 2017：小さな Transformer で数字列の反転 ════════════════════
L, V, DM, DFF = 8, 10, 32, 64
STEPS, BATCH = 1500, 128


def sinusoid(L, d):
    pos = np.arange(L)[:, None]; i = np.arange(d)[None, :]
    ang = pos / np.power(10000, (2 * (i // 2)) / d)
    return np.where(i % 2 == 0, np.sin(ang), np.cos(ang)).astype(np.float32)


PE = jnp.asarray(sinusoid(L, DM))


def tf_init(key):
    ks = jax.random.split(key, 8); n = lambda k, s: jax.random.normal(k, s) * (1 / np.sqrt(s[0]))
    return {"emb": jax.random.normal(ks[0], (V, DM)) * .5, "wq": n(ks[1], (DM, DM)), "wk": n(ks[2], (DM, DM)), "wv": n(ks[3], (DM, DM)),
            "wo": n(ks[4], (DM, DM)), "f1": n(ks[5], (DM, DFF)), "c1": jnp.zeros(DFF), "f2": n(ks[6], (DFF, DM)), "c2": jnp.zeros(DM),
            "out": n(ks[7], (DM, V)), "g1": jnp.ones(DM), "g2": jnp.ones(DM)}


def ln(x, g):
    mu = x.mean(-1, keepdims=True); var = x.var(-1, keepdims=True)
    return g * (x - mu) / jnp.sqrt(var + 1e-5)


def tf_attn(p, tok, use_pe=True):
    """自己注意 1 層（1 ヘッド）。返り値：Q・K・V・重み A・出力 Z。"""
    x = p["emb"][tok] * np.sqrt(DM) / 4 + (PE if use_pe else 0.0)
    q, k, v = x @ p["wq"], x @ p["wk"], x @ p["wv"]
    s = q @ jnp.swapaxes(k, -1, -2) / np.sqrt(DM)
    a = jax.nn.softmax(s, axis=-1)
    return x, q, k, v, s, a


def tf_apply(p, tok, use_pe=True):
    x, q, k, v, s, a = tf_attn(p, tok, use_pe)
    h = ln(x + (a @ v) @ p["wo"], p["g1"])
    h = ln(h + jax.nn.relu(h @ p["f1"] + p["c1"]) @ p["f2"] + p["c2"], p["g2"])
    return h @ p["out"]


def tf_trainer(use_pe):
    def loss(p, tok, y):
        lg = tf_apply(p, tok, use_pe)
        return -jnp.mean(jnp.take_along_axis(jax.nn.log_softmax(lg), y[..., None], -1))

    @jax.jit
    def step(p, st, t, tok, y):
        g = jax.grad(loss)(p, tok, y)
        return adam(p, g, st, 3e-3, t)

    @jax.jit
    def acc(p, tok, y):
        return jnp.mean(jnp.argmax(tf_apply(p, tok, use_pe), -1) == y)
    return step, acc


TEST_TOK = np.random.default_rng(999).integers(0, V, (2000, L)).astype(np.int32)
TEST_Y = TEST_TOK[:, ::-1].copy()
t0 = time.time()
curves = {True: [], False: []}; p_keep = None
for use_pe in (True, False):
    step, acc = tf_trainer(use_pe)
    for s in SEEDS[:3]:
        key = jax.random.PRNGKey(10 + s); p = tf_init(key); st = zeros_like(p)
        rng = np.random.default_rng(200 + s); cur = []
        for t in range(1, STEPS + 1):
            tok = rng.integers(0, V, (BATCH, L)).astype(np.int32)
            p, st = step(p, st, t, jnp.asarray(tok), jnp.asarray(tok[:, ::-1].copy()))
            if t % 25 == 0 or t == 1:
                cur.append((t, float(acc(p, TEST_TOK, TEST_Y))))
        curves[use_pe].append(cur)
        if use_pe and s == SEEDS[0]:
            p_keep = p
R["k7_seconds"] = round(time.time() - t0, 1)
fin = {k: [c[-1][1] for c in v] for k, v in curves.items()}
R["k7_final_acc_pct"] = {("with_pe" if k else "no_pe"): {"mean": round(100 * float(np.mean(v)), 2), "sd": round(100 * float(np.std(v, ddof=1)), 2)} for k, v in fin.items()}
R["k7_params"] = nparams(tf_init(jax.random.PRNGKey(0)))
ex_tok = np.array([[3, 1, 4, 1, 5, 9, 2, 6]], dtype=np.int32)
_, Q, K_, Vv, S_, A = [np.asarray(z)[0] for z in tf_attn(p_keep, jnp.asarray(ex_tok))]
R["k7_example"] = {"tokens": ex_tok[0].tolist(), "pred": np.asarray(jnp.argmax(tf_apply(p_keep, jnp.asarray(ex_tok)), -1))[0].tolist(),
                   "antidiag_weight_mean": round(float(np.mean(A[np.arange(L), L - 1 - np.arange(L)])), 3)}
# テスト 2,000 列で、反対側の位置にかかる重みの平均
_, _, _, _, _, At = tf_attn(p_keep, jnp.asarray(TEST_TOK))
R["k7_antidiag_test_mean"] = round(float(np.asarray(At)[:, np.arange(L), L - 1 - np.arange(L)].mean()), 3)
print("k7", R["k7_final_acc_pct"], R["k7_example"], R["k7_antidiag_test_mean"], R["k7_params"], R["k7_seconds"], "s", flush=True)

# ── 図 21（k7_fc）：A 学習曲線（位置の符号あり・なし） B 注意の重みの行列 ──
fig, (a1, a2) = plt.subplots(1, 2, figsize=(8.6, 3.6), gridspec_kw={"width_ratios": [1.35, 1]})
for use_pe, col, ls, lab in ((False, INK, "-", "位置の符号なし"), (True, dp.EST, "-", "位置の符号あり")):
    arr = np.array([[v for _, v in c] for c in curves[use_pe]]) * 100; ts = np.array([t for t, _ in curves[use_pe][0]])
    mu, sd = arr.mean(0), arr.std(0, ddof=1)
    a1.fill_between(ts, mu - sd, mu + sd, color=col, alpha=.15, lw=0, gid="band")
    a1.plot(ts, mu, color=col, ls=ls, lw=dp.LW_DATA, label=lab)
a1.axhline(10, color=dp.BASE, ls=dp.BASE_LS, lw=1.0)
a1.text(STEPS, 12, "当て推量 10 %", ha="right", va="bottom", fontsize=8.5, color=GRAY)
a1.set_xlabel("学習の歩数 [回]"); a1.set_ylim(0, 112); a1.set_xlim(0, STEPS)
dp.ylabel_top(a1, "テストの正解率 [%]（3 回の平均 ± SD）"); dp.legend_top(a1, ncol=1)
dp.panel_label(a1, "A")
im = a2.imshow(A, cmap=GRAYS, vmin=0, vmax=1)
a2.set_xticks(range(L)); a2.set_yticks(range(L))
a2.set_xticklabels([f"{i + 1}\n{d}" for i, d in enumerate(ex_tok[0])], fontsize=8); a2.set_yticklabels([str(i + 1) for i in range(L)], fontsize=8)
a2.set_xlabel("見に行く入力の位置 [番目]（下は数字）"); dp.ylabel_top(a2, "出力の位置 [番目]")
for sp in a2.spines.values(): sp.set_visible(True); sp.set_color(GRAY); sp.set_linewidth(.6)
dp.panel_label(a2, "B")
cb = fig.colorbar(im, ax=a2, fraction=.046, pad=.04); cb.outline.set_linewidth(.5); cb.ax.tick_params(labelsize=8)
cb.ax.set_xlabel("重み [0〜1]", fontsize=8)
dp.finish(fig, caption="自己注意 1 層の数字列の反転の学習と注意の重み", no=21)
dp.save(fig, OUT / "k7_fc")

# ── 図 20（k7_fb）：スケールド・ドット積注意の手順（学習済みの実際の値） ──
dk = 8  # 見やすさのため、Q・K・V の最初の 8 次元だけを描く（重みの計算は 32 次元すべて）
fig = plt.figure(figsize=(9.2, 3.4))


def mat(rect, M, title, cmap=DIV, sym=True, note=None, edge=GRAY):
    a = fig.add_axes(rect)
    vm = np.abs(M).max() if sym else 1
    a.imshow(M, cmap=cmap, vmin=-vm if sym else 0, vmax=vm, aspect="equal"); a.set_xticks([]); a.set_yticks([])
    for sp in a.spines.values(): sp.set_visible(True); sp.set_color(edge); sp.set_linewidth(1.4 if edge == ORG else .6)
    a.text(0.5, 1.06, title, transform=a.transAxes, ha="center", va="bottom", fontsize=10, color=INK)
    if note: a.text(0.5, -0.08, note, transform=a.transAxes, ha="center", va="top", fontsize=8.5, color=GRAY)
    return a


mat([0.02, 0.40, 0.11, 0.42], Q[:, :dk], "Q", note="8 語 × d_k")
mat([0.15, 0.40, 0.11, 0.42], K_[:, :dk].T, "Kᵀ", note="d_k × 8 語")
fig.text(0.135, 0.61, "×", ha="center", va="center", fontsize=14, color=INK)
mat([0.33, 0.40, 0.14, 0.42], S_, "QKᵀ / √d_k", note="似ている度合い")
mat([0.55, 0.40, 0.14, 0.42], A, "softmax", cmap=GRAYS, sym=False, note="行の和が 1 の重み", edge=ORG)
mat([0.74, 0.40, 0.06, 0.42], Vv[:, :dk][:, :4], "V", note="中身")
fig.text(0.81, 0.61, "＝", ha="center", va="center", fontsize=14, color=INK)
mat([0.83, 0.40, 0.06, 0.42], (A @ Vv)[:, :4], "出力", note="重み付きの和")
fig.text(0.715, 0.61, "×", ha="center", va="center", fontsize=14, color=INK)
for x0, x1 in ((0.272, 0.322), (0.478, 0.54)):
    fig.add_artist(patches.FancyArrowPatch((x0, 0.61), (x1, 0.61), transform=fig.transFigure, arrowstyle="-|>", mutation_scale=14, color=INK, lw=1.3))
fig.text(0.5, 0.24, "Attention(Q, K, V) = softmax( QKᵀ / √d_k ) V", ha="center", va="center", fontsize=13, color=INK)
fig.text(0.5, 0.12, "入力 3 1 4 1 5 9 2 6 で学習後の値（Q・K・V は最初の数次元だけを表示）。青＝負・橙＝正、softmax は白＝0・墨＝1",
         ha="center", va="bottom", fontsize=8.5, color=GRAY)
save_concept(fig, "k7_fb", "スケールド・ドット積注意の計算の流れ", 20)

# ── 図 19（k7_fa）：順に読む RNN と、全部を一度に見る自己注意（概念図） ──
fig, axs = plt.subplots(2, 1, figsize=(8.6, 4.2))
words = 6
for r, a in enumerate(axs):
    a.set_xlim(-0.6, 10.5); a.set_ylim(-0.75, 1.35); a.axis("off")
    xs = np.linspace(0.6, 9.4, words)
    for i, x in enumerate(xs):
        a.add_patch(patches.FancyBboxPatch((x - .45, 0.0), .9, .5, boxstyle="round,pad=.02", fc="white", ec=INK, lw=1.2))
        a.plot([x - .25, x + .25], [0.25, 0.25], color=GRAY, lw=2.2, solid_capstyle="round")
    if r == 0:
        for i in range(words - 1):
            a.annotate("", xy=(xs[i + 1] - .5, .25), xytext=(xs[i] + .5, .25), arrowprops=dict(arrowstyle="-|>", color=BLUE, lw=1.6))
        a.text(5.0, -0.35, "最初の語から最後の語まで 5 歩。前の計算が終わるまで次へ進めない", ha="center", va="center", fontsize=9, color=GRAY)
        a.text(-0.6, 1.1, "A", fontsize=12, fontweight="bold", color=INK, va="center"); a.text(-0.2, 1.1, "RNN（再帰型ネット）：1 語ずつ順に読む", fontsize=10, color=INK, va="center")
    else:
        src = 4
        for i, x in enumerate(xs):
            if i == src: continue
            w = [0.9, 0.3, 0.5, 2.6, 0, 0.6][i]
            a.annotate("", xy=(x, 0.55), xytext=(xs[src], 0.55),
                       arrowprops=dict(arrowstyle="-", color=ORG, lw=w, connectionstyle=f"arc3,rad={(1 if x < xs[src] else -1) * 0.9 / abs(x - xs[src])}"))
        a.add_patch(patches.FancyBboxPatch((xs[src] - .45, 0.0), .9, .5, boxstyle="round,pad=.02", fc="#fbeee6", ec=ORG, lw=1.6))
        a.text(5.0, -0.35, "どの語の間も 1 歩で、全部を同時に計算できる。線の太さ＝注意の重み", ha="center", va="center", fontsize=9, color=GRAY)
        a.text(-0.6, 1.1, "B", fontsize=12, fontweight="bold", color=INK, va="center"); a.text(-0.2, 1.1, "自己注意：全部の語を一度に見比べる", fontsize=10, color=INK, va="center")
save_concept(fig, "k7_fa", "順に読む RNN と全部を一度に見る自己注意", 19)

R["k7_setup"] = {"L": L, "vocab": V, "d_model": DM, "d_ff": DFF, "heads": 1, "layers": 1, "steps": STEPS, "batch": BATCH, "lr": 3e-3,
                 "seeds_init": [10 + s for s in SEEDS[:3]], "seeds_data": [200 + s for s in SEEDS[:3]], "test_seed": 999, "test_n": len(TEST_TOK)}
R["k6_setup"] = {"steps": EPOCH_STEPS, "lr": 1e-2, "l2": 1e-4, "seeds_init": SEEDS, "seeds_subset": [100 + s for s in SEEDS], "split_seed": 0}
json.dump(R, open(OUT / "results.json", "w"), ensure_ascii=False, indent=1)

# ── 入口の挿絵：SVG → PNG（2 倍、背景は透明） ──
for k in ("k6_s1", "k7_s1"):
    svg = HERE / "img" / f"{k}.svg"
    if svg.exists():
        subprocess.run(["node", str(HERE / "shoot_svg.js"), str(svg), str(OUT / f"{k}.png")], check=True)
print(json.dumps(R, ensure_ascii=False))
