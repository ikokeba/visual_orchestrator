"""拡大図の例（examples/zoom）のプロット：皮膚から戻る光の強さ（波長ごと）。糖が少ない／多いの 2 本。
形は説明用の模式（水の吸収 1.45・1.93 µm、糖の吸収 1.61・2.27 µm 付近）。糖の差は見えるように誇張している。
使い方：uv run --with matplotlib --with numpy python make_plot.py （spectrum.png を書く）"""
import numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
plt.rcParams['font.family'] = ['Noto Sans JP', 'Noto Sans CJK JP', 'IPAexGothic', 'sans-serif']
lam = np.linspace(1.0, 2.4, 400)
def ret(g):
    base = 0.82 - 0.10 * (lam - 1.0) - 0.35 * np.exp(-((lam - 1.45) / .06) ** 2) - 0.45 * np.exp(-((lam - 1.93) / .07) ** 2)
    return base - g * (0.07 * np.exp(-((lam - 1.61) / .035) ** 2) + 0.09 * np.exp(-((lam - 2.27) / .04) ** 2))
fig, ax = plt.subplots(figsize=(8, 2.6), dpi=150)
ax.plot(lam, ret(0), color='#8a94a3', lw=2, ls=(0, (4, 3)), label='糖が少ない')
ax.plot(lam, ret(1), color='#2e9e57', lw=2.6, label='糖が多い')
for c in (1.61, 2.27): ax.axvspan(c - .05, c + .05, color='#c8571b', alpha=.12, lw=0)
ax.set_xlim(1.0, 2.4); ax.set_yticks([]); ax.set_xlabel('波長（µm）')
for s in ('top', 'right', 'left'): ax.spines[s].set_visible(False)
ax.spines['bottom'].set_position(('outward', 5))
ax.legend(frameon=False, loc='lower left', ncol=2)
fig.tight_layout(); fig.savefig('spectrum.png', transparent=False, facecolor='white')
