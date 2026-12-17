#!/usr/bin/env python3
"""核の図の「段ごとの波形」（steps の右の図）を、同じ横軸・同じ印の位置で縦に積む 1 段ずつの PNG にする。平面の plot（立体にしない）。
色と線は kit/dataplots の役目の色（INK・EST・AUX・MUTE、本線 LW_MAIN）。字は撮る幅で 22 px 以上（wide 836 px・narrow 556 px の図に描く）。

使い方：python3 stackplot.py 段.json 出力フォルダ   → p_wide_<id>.png・p_narrow_<id>.png（2 倍の解像度）

段.json の形（例は examples/k1/gen_data.py が書く stack.json）：
{ "x": [...] または {"start":0,"step":0.005,"n":1000},
  "xlim": [0, 5], "xticks": [0,1,2,3,4,5], "xlabel": "時間 [s]",
  "vlines": [0.41, 1.25],                 # すべての段に引く縦の破線（橙）。見つけた出来事の時刻など
  "widths": {"wide": 836, "narrow": 556},
  "rows": [ { "id": "r0", "y": [...], "role": "aux|main|est",  # 本線
              "ghost": [...],                                  # 薄く重ねる線（通す前など）
              "fill": true,                                    # 線の下を薄く塗る
              "line2": {"y": [...], "role": "est", "dash": true},  # しきい値など 2 本目
              "marks": [{"x": 0.41, "y": 1.2, "kind": "o|x", "role": "est|mute"}],
              "bracket": {"x0": 1.1, "x1": 1.25, "y": 0.5, "text": "窓 150 ms"},
              "height": {"wide": 130, "narrow": 116} } ] }
最後の段だけ横軸の目盛りと名前を出す。縦軸は段ごとに大きさをそろえて見せる（目盛りは出さない。図の下の注で断る）。
"""
import json, pathlib, sys
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "dataplots"))
import dataplots as dp  # noqa: E402

plt = dp.setup()
PX = 100                        # 1 インチ = 100 px で組む（字 22 px = 15.84 pt）
TPX = 22


def pt(px):
    return px * 72 / PX


ROLE = {"main": dp.INK, "ink": dp.INK, "aux": dp.AUX, "est": dp.EST, "mute": dp.MUTE}


def draw(D, row, w, h, last):
    x = np.asarray(D["_x"]); y = np.asarray(row["y"], float)
    bot = TPX * 2.9 if last else 0
    fig = plt.figure(figsize=(w / PX, (h + bot) / PX), dpi=PX)
    ax = fig.add_axes([0.022 * 836 / w, bot / (h + bot), 1 - 0.044 * 836 / w, h / (h + bot)])
    ys = [y] + ([np.asarray(row["line2"]["y"], float)] if row.get("line2") else [])
    lo = min(v.min() for v in ys); hi = max(v.max() for v in ys)
    if row.get("fill"): lo = min(lo, 0)
    span = (hi - lo) or 1.0; top = 0.34 if row.get("marks") else 0.12
    ax.set_xlim(*D.get("xlim", [x[0], x[-1]])); ax.set_ylim(lo - 0.10 * span, hi + top * span)
    ax.grid(True, axis="x", color=dp.GRID, lw=1.0); ax.grid(False, axis="y")
    for s in ("left", "top", "right"): ax.spines[s].set_visible(False)
    ax.spines["bottom"].set_color(dp.INK if last else dp.BASE); ax.spines["bottom"].set_linewidth(1.0)
    ax.set_yticks([])
    if D.get("xticks") is not None: ax.set_xticks(D["xticks"])
    if last:
        ax.tick_params(axis="x", labelsize=pt(TPX), length=5, width=1.0, colors=dp.INK, pad=4)
        if D.get("xlabel"): ax.set_xlabel(D["xlabel"], fontsize=pt(TPX), color=dp.INK, labelpad=3)
    else:
        ax.tick_params(axis="x", labelbottom=False, length=0)
    for v in D.get("vlines", []): ax.axvline(v, color=dp.EST, lw=1.8, ls=(0, (4, 3)), alpha=.8, zorder=1)
    col = ROLE.get(row.get("role", "main"), dp.INK)
    if row.get("ghost") is not None:
        g = np.asarray(row["ghost"], float); gs = (hi - lo) / ((g.max() - g.min()) or 1) * .95
        ax.plot(x, (g - g.mean()) * gs + y.mean(), color=dp.AUX, lw=1.8, alpha=.28, zorder=2)
    if row.get("fill"): ax.fill_between(x, 0, y, color=col, alpha=.08, lw=0, zorder=2)
    ax.plot(x, y, color=col, lw=dp.LW_MAIN if col == dp.INK else dp.LW_DATA, zorder=3, solid_joinstyle="round")
    if row.get("line2"):
        l2 = row["line2"]; ax.plot(x, l2["y"], color=ROLE.get(l2.get("role", "est")), lw=dp.LW_MAIN, ls=(0, (5, 3)) if l2.get("dash") else "-", zorder=4)
    for m in row.get("marks", []):
        c = ROLE.get(m.get("role", "est"))
        if m.get("kind", "o") == "o":
            ax.plot(m["x"], m["y"] + .13 * span, "o", ms=pt(TPX * .95), mfc="white", mec=c, mew=2.6, zorder=5, clip_on=False)
        else:
            ax.plot(m["x"], m["y"], "x", ms=pt(TPX * .8), mec=c, mew=3.2, zorder=5, clip_on=False)
    if row.get("bracket"):
        b = row["bracket"]; yb = b["y"]
        ax.plot([b["x0"], b["x0"], b["x1"], b["x1"]], [yb - .05 * span, yb, yb, yb - .05 * span], color=dp.AUX, lw=2.6, zorder=6)
        ax.text(b["x1"] + .07, yb - .02 * span, b["text"], ha="left", va="center", fontsize=pt(TPX), color=dp.AUX, fontweight="bold", zorder=6,
                bbox=dict(fc="white", ec="none", pad=1.5, alpha=.9))
    return fig


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    D = json.load(open(sys.argv[1])); out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    x = D["x"]; D["_x"] = np.arange(x["n"]) * x["step"] + x["start"] if isinstance(x, dict) else np.asarray(x, float)
    widths = D.get("widths", {"wide": 836, "narrow": 556})
    for lay, w in widths.items():
        for i, row in enumerate(D["rows"]):
            last = i == len(D["rows"]) - 1
            h = (row.get("height") or {}).get(lay, 130)
            fig = draw(D, row, w, h, last)
            fig.savefig(out / f"p_{lay}_{row['id']}.png", dpi=PX * 2); plt.close(fig)
    print("書いた：", " ".join(sorted(p.name for p in out.glob("p_*.png"))))


if __name__ == "__main__":
    main()
