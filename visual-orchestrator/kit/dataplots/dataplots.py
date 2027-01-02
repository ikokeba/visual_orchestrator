"""dataplots.py — 実データの図（個別の例 → 分布 → 統計）を、論文の図表の作法（FIGURE_RULES.md）で描く部品（visual-orchestrator の kit）。

visual-orchestrator の「実データの図」の決まり（references/common-rules.md §3.0 基本の考え方・entry-and-realdata.md §3.7）で使う。資料（motion-visual-handbook）と
スライド（kit/slides、slide-patterns の型 case・evidence）の両方に、SVG と PNG で貼る。

図の 6 種（生体信号の推定の既定の組。ほかの分野は §3.7 の表の読み替え）
  fig_raw         ① 1 例の生の信号（数秒）。拍の立ち上がりなどの印つき
  fig_course      ② 1 例の課題中の時系列（拍ごとの値）。課題の区間を帯、カフなどの測定を点で
  fig_beat_fit    ③ 1 単位（1 拍）の取り出しと当てはめ。ガウスの和を最小二乗で当て、成分と RMSE を出す
  fig_overlay     ④ 推定した波形と真値の重ね（形と水準のずれを見る）
  fig_cases       ⑤ 良い例・中央・悪い例の真値と推定の時系列（pick_cases で順位から機械的に選ぶ）
  fig_error_dist  ⑥ 誤差の分布：ヒストグラムと Bland–Altman（ME・SD・±1.96 SD・n をページの数値と同じ計算で）
  fig_metric_dist ⑥ の別形：人ごとの指標（MAE・ME）の分布
  fig_hbar        横棒（項目名が長い比較。大きさ順・値を棒の右に）

作法（FIGURE_RULES.md。資料：荒瀬「科学論文での図表作成のルール」人間ドック 2024）
  - 図の題は本文の figcaption に「図 N　体言止め」で書く（画像には入れない。caption=・no= は書き方の確認用）。図の上に題を置かない。
  - 色は役目で固定（ka の決定 2026-12-02：いまの色のまま）：真値・主＝墨の実線（いちばん濃く太い）、推定＝橙、2 番目の系列・補助＝青、
    当てはめ＝緑、基準線＝灰の点線。文字は黒と灰だけ。白黒で刷っても濃さか線の種類で見分けられることを check() が確かめる。
  - 1 つの枠の折れ線は 4 本まで。折れ線は縦の範囲の約 2/3（fit23）。線の太さは 軸 ＜ 0 の線 ＜ データ。
  - 軸にはラベルと単位。縦軸のラベルは軸の上に横書き。文字の傾きは 30 度まで。目盛りの数字は太字にしない。
  - 凡例はグラフの上に、線の上下の並びと同じ順で（legend_top）。記号の説明に「：」を入れない。
  - 複数の枠は A・B・C（panel_label）。棒とヒストグラムは 0 から。
  - save() は毎回 check(fig) を呼び、外れていれば「注意」を出す（止めはしない。0 にしてから使う）。

決まり（データ）
  - 値は必ず実データか、材料の仕組み（シミュレータ・学習済みモデル）で作ったデータで描く。どちらも無いときだけ合成し、
    synthetic=True で図の右上に「合成」と入れる（数値の主張には使わない）。
  - 例は pick_cases で選ぶ（既定は人ごとの MAE の 5・50・95 パーセンタイルに最も近い人）。選び方は枠の名前に入る。
  - 図ごとに source_band() で出典の帯の文を作り、slide-patterns の `<!-- source: … -->` か資料のキャプションに使う。

使い方（Python 3.10+、numpy・scipy・matplotlib）
  import sys; sys.path.insert(0, "<visual-orchestrator>/kit/dataplots"); import dataplots as dp
  dp.setup()                                   # 書体（Noto Sans JP / Noto Sans CJK JP）と線の太さ
  fig = dp.fig_raw(t, ppg, marks=dp.beat_feet(t, ppg), caption="s01654 のこめかみの動脈の断面積（安静の 10 秒）", no=1,
                   ylabel="断面積 [mm²]")
  dp.save(fig, "out/f1_raw")                   # 注意を出してから out/f1_raw.svg・.png と、操作版 .html・.json

用途（FIGURE_RULES §10。作る前に利用者に聞く）
  dp.setup()                                            # 画面・スライド（既定）
  dp.setup(profile="paper", journal="nature", width="single")   # 論文投稿用：段の幅・誌の字の大きさ・PDF（書体埋め込み）
"""
from __future__ import annotations

import colorsys
import math
import re
from pathlib import Path

import numpy as np

# 役目の色と線（FIGURE_RULES C2〜C4）
INK, MUTE, EST, BASE, AUX, FIT, BAND, HIST = "#18212d", "#5b6370", "#c8571b", "#8a94a3", "#1f4e8c", "#0f7b6c", "#e9edf3", "#1f4e8c"
EST_LS, BASE_LS, AUX_LS = "-", (0, (1.2, 1.6)), (0, (3, 2))
LW_DATA, LW_MAIN, LW_AXIS, LW_ZERO, LW_AUX, LW_REF = 2.4, 2.8, 1.0, 1.2, 1.8, 1.8   # 本線は 2.2〜2.8 pt（style_pass が整える）
GRID = "#e4e8ee"                      # 薄い格子
TARGET_PX = 1400                      # 書き出す幅 [px]（資料の本文幅 860 px に載せると 0.6 倍前後）
MIN_TEXT_PX = 24                      # 図の中の字の最小 [px]（0.6 倍して 14 px 相当）
CAPTION_IN_IMAGE = False              # 図の題は本文の figcaption に任せ、画像の中に入れない（FIGURE_RULES T1）
FONTS = ["Noto Sans JP", "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", "Meiryo", "DejaVu Sans"]
STYLE = {  # 系列の役目
    "main": dict(color=INK, ls="-", lw=LW_DATA), "main2": dict(color=AUX, ls="-", lw=LW_DATA),
    "est": dict(color=EST, ls=EST_LS, lw=LW_DATA), "base": dict(color=BASE, ls=BASE_LS, lw=LW_REF), "aux": dict(color=AUX, ls=AUX_LS, lw=LW_AUX),
}
CAP_H = .42  # 図の下の題の高さ（インチ）

# 用途（FIGURE_RULES §10）。既定は画面・スライド（screen）。論文投稿用は setup(profile="paper", journal=…, width=…)。
# 誌の規格は scipilot-figure（MIT）の references/journal_specs.md から写した。投稿の前に、その誌の最新の投稿規定で確かめる。
JOURNALS = {  # 幅はインチ、字は pt（最小, 既定）、dpi は写真・色の図、line_dpi は線の図
    "nature":   dict(name="Nature 系列", single=3.5, onehalf=4.7, double=7.2, font=(5, 7), dpi=300, line_dpi=600, panel="a"),
    "science":  dict(name="Science", single=2.2, onehalf=4.7, double=7.2, font=(5, 7), dpi=300, line_dpi=600, panel="A"),
    "ieee":     dict(name="IEEE", single=3.5, onehalf=None, double=7.16, font=(8, 9), dpi=600, line_dpi=600, panel="(a)"),
    "elsevier": dict(name="Elsevier（Cell 系を含む）", single=3.54, onehalf=5.5, double=7.48, font=(7, 8), dpi=300, line_dpi=1000, panel="(A)"),
    "pnas":     dict(name="PNAS", single=3.42, onehalf=4.5, double=7.0, font=(6, 7), dpi=300, line_dpi=600, panel="(A)"),
}
PROFILE = {"name": "screen"}
PAPER_FONTS = ["Arial", "Helvetica", "Liberation Sans", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", "Meiryo", "DejaVu Sans"]


def _jp_fonts(fm) -> list[str]:
    """日本語（「あ」と「図」）の字を持つ書体の名前。豆腐（□）の図を出さないために使う。"""
    from matplotlib.ft2font import FT2Font
    out = []
    for f in fm.fontManager.ttflist:
        if f.name in out or "Last Resort" in f.name:   # Last Resort は全部の字を「無い字の印」で描くので数えない
            continue
        try:
            cm = FT2Font(f.fname).get_charmap()
        except Exception:
            continue
        if ord("あ") in cm and ord("図") in cm:
            out.append(f.name)
    import re
    good = re.compile(r"JP|CJK|Gothic|Mincho|Meiryo|Hiragino|IPA|Takao|Hei")
    return sorted(out, key=lambda n: (not good.search(n) or "Unifont" in n, n))


def setup(font_files: list[str] | None = None, profile: str = "screen", journal: str = "nature", width: str | float = "single",
          allow_no_jp: bool = False):
    """matplotlib の書体と線を決める。font_files に .ttf/.otf を渡すと登録する（クラウドで日本語の書体が無いとき）。
    profile="screen"（既定）：資料・スライド用。幅 1400 px の PNG と SVG、字は 14 px 相当以上、操作版の HTML も書く。
    profile="paper"：論文投稿用（FIGURE_RULES §10）。journal は JOURNALS のキー、width は "single"・"onehalf"・"double" か
    インチの数。save() は図をその幅に縮め、字を誌の範囲に収め、線を細くし、PDF（書体を埋め込む fonttype 42）・SVG・PNG（誌の DPI）を書く。
    日本語の字を持つ書体が 1 つも無いと止まる（字が □ になった図を出さない）。font_files で書体を渡すか、字が英数字だけの図なら allow_no_jp=True。"""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.font_manager as fm
    import matplotlib.pyplot as plt
    for f in font_files or []:
        fm.fontManager.addfont(f)
    names = {f.name for f in fm.fontManager.ttflist}
    fam = [n for n in FONTS if n in names] + [n for n in names if n.startswith("Noto Sans JP")]
    jp = _jp_fonts(fm)
    if not any(n in jp for n in fam):
        if jp:
            fam = [n for n in fam if n != "DejaVu Sans"] + jp[:1] + ["DejaVu Sans"]   # 一覧に無い日本語の書体でも、字を持っていれば使う
        elif not allow_no_jp:
            raise RuntimeError("日本語の字を持つ書体が無い。このままでは図の字が □ になる。"
                               "setup(font_files=['…/NotoSansJP-Regular.otf']) で書体を渡す。字が英数字だけの図なら setup(allow_no_jp=True)")
    plt.rcParams.update({
        "font.family": fam or ["DejaVu Sans"], "font.size": 11, "axes.titlesize": 11, "axes.labelsize": 11, "xtick.labelsize": 10.5, "ytick.labelsize": 10.5,
        "legend.fontsize": 10.5, "axes.grid": True, "grid.color": GRID, "grid.linewidth": .8, "axes.axisbelow": True, "lines.markersize": 6.5,
        "lines.markeredgewidth": 1.5, "xtick.major.size": 4.5, "ytick.major.size": 4.5, "axes.titleweight": "normal",
        "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": INK, "axes.labelcolor": INK,
        "xtick.color": INK, "ytick.color": INK, "axes.linewidth": LW_AXIS, "xtick.major.width": LW_AXIS, "ytick.major.width": LW_AXIS,
        "lines.linewidth": LW_DATA, "legend.frameon": False, "svg.fonttype": "none", "figure.dpi": 100, "axes.unicode_minus": True,
        "figure.facecolor": "white", "axes.facecolor": "white", "font.weight": "normal",
        "pdf.fonttype": 42, "ps.fonttype": 42,
    })
    PROFILE.clear(); PROFILE["name"] = "screen"
    if profile == "paper":
        if journal not in JOURNALS:
            raise ValueError(f"journal は {', '.join(JOURNALS)} のどれか（ほかの誌は JOURNALS に足す）：{journal}")
        j = JOURNALS[journal]; w = j.get(width) if isinstance(width, str) else float(width)
        if not w:
            raise ValueError(f"{j['name']} に {width} の幅はありません")
        lo, hi = j["font"]
        PROFILE.update(name="paper", journal=journal, width=float(w), font_min=lo, font=hi, dpi=j["line_dpi"], panel=j["panel"])
        pf = [n for n in PAPER_FONTS if n in names]
        plt.rcParams.update({
            "font.family": pf or fam or ["DejaVu Sans"], "font.size": hi, "axes.labelsize": hi, "axes.titlesize": hi, "xtick.labelsize": max(lo, hi - 1),
            "ytick.labelsize": max(lo, hi - 1), "legend.fontsize": max(lo, hi - 1), "axes.linewidth": .6, "xtick.major.width": .6, "ytick.major.width": .6,
            "xtick.major.size": 3, "ytick.major.size": 3, "lines.linewidth": 1.2, "lines.markersize": 3.5, "lines.markeredgewidth": .8,
            "grid.linewidth": .4, "axes.grid": False,
        })
    elif profile != "screen":
        raise ValueError(f"profile は screen か paper：{profile}")
    return plt


def _plt():
    import matplotlib.pyplot as plt
    return plt


def fmt(x, nd=1, sign=False):
    """小数の桁をそろえ、負の数は「−」（U+2212）で書く（FIGURE_RULES R5）。"""
    s = f"{x:+.{nd}f}" if sign else f"{x:.{nd}f}"
    return s.replace("-", "−")


# ── 作法の部品 ──────────────────────────────────────────

def ylabel_top(ax, text):
    """縦軸のラベルを軸の上に横書きで置く（FIGURE_RULES A2）。軸の上端から 5 pt 上（軸の高さに依らない）。"""
    ax.set_ylabel("")
    ax._ytop = text
    t = ax.annotate(text, xy=(0, 1), xycoords="axes fraction", xytext=(0, 5), textcoords="offset points", ha="left", va="bottom", fontsize=10.5, color=INK)
    t._top = True; ax._ytop_text = t


def panel_label(ax, letter, text=""):
    """複数の枠の名前 A・B・C（FIGURE_RULES A8）。縦軸のラベルがあればその上に置く（高さは style_pass が字の大きさに合わせる）。"""
    dy = 5 + (21 if getattr(ax, "_ytop", None) else 0)
    if PROFILE["name"] == "paper" and letter:   # 誌の書き方（a・A・(a)・(A)）に合わせる
        pat = PROFILE["panel"]; L = letter.lower() if pat.strip("()").islower() else letter.upper()
        letter = f"({L})" if pat.startswith("(") else L
    a = ax.annotate(letter, xy=(0, 1), xycoords="axes fraction", xytext=(0, dy), textcoords="offset points", ha="left", va="bottom", fontsize=12, fontweight="bold", color=INK)
    a._top = True; ax._panel_letter = a
    if text:
        d = ax.annotate(text, xy=(0, 1), xycoords="axes fraction", xytext=(16 if letter else 0, dy), textcoords="offset points", ha="left", va="bottom", fontsize=10.5, color=INK)
        d._top = True; ax._panel_desc = d


def fit23(ax, ys, frac=2 / 3):
    """折れ線が縦の範囲の約 2/3 を占めるように目盛りの範囲を決める（FIGURE_RULES C8）。"""
    ys = np.asarray(ys, float); lo, hi = np.nanmin(ys), np.nanmax(ys); r = (hi - lo) or 1; pad = r * (1 / frac - 1) / 2
    ax.set_ylim(lo - pad, hi + pad)


def legend_top(ax, handles=None, labels=None, ncol=None):
    """凡例をグラフの上に、線の上下の並び（平均の高さの高い順）と同じ順で置く（FIGURE_RULES A6）。"""
    h, l = ax.get_legend_handles_labels() if handles is None else (handles, labels)
    def lev(hd):
        try:
            return -float(np.nanmean(np.asarray(hd.get_ydata(), float)))
        except Exception:
            return 0.0
    order = sorted(range(len(h)), key=lambda i: lev(h[i]))
    h = [h[i] for i in order]; l = [l[i] for i in order]
    ax.legend(h, l, loc="lower right", bbox_to_anchor=(1, 1.02), ncol=ncol or len(h), fontsize=9, borderaxespad=0, handlelength=2.6, columnspacing=1.2)


def bar_width(n_gap=1):
    """棒の幅 a と間 b を b ≤ a ≤ 2b にする（FIGURE_RULES B1）。間隔 1 あたり a = 0.6、b = 0.4。"""
    return .6 * n_gap


def _stat(ax, text, loc="tr"):
    x, ha = (1, "right") if loc[1] == "r" else (0.01, "left")
    if loc[1] == "l": ax.spines["left"].set_zorder(6)   # 白い下地で縦軸を消さない
    ax.text(x, .97, text, transform=ax.transAxes, ha=ha, va="top", fontsize=9, color=MUTE, zorder=5,
            bbox=dict(boxstyle="square,pad=.25", fc="white", ec="none", alpha=1))


def finish(fig, caption="", no=None, synthetic=False):
    """図の下に「図 N　題」を置き、余白を整える（FIGURE_RULES T1・T2）。"""
    w, h = fig.get_size_inches()
    if caption and not CAPTION_IN_IMAGE:
        fig.tight_layout()
        head = f"図 {no}　" if no is not None else ""
        fig._caption = head + caption       # check() が題の書き方だけ確かめる。画像には入れない
    elif caption:
        fig.set_size_inches(w, h + CAP_H)
        fig.tight_layout(rect=(0, CAP_H / (h + CAP_H), 1, 1))
        head = f"図 {no}　" if no is not None else ""
        fig.text(.5, .012, head + caption, ha="center", va="bottom", fontsize=11, fontweight="bold", color=INK)
        fig._caption = head + caption
    else:
        fig.tight_layout()
    if synthetic:
        fig._vo_synthetic = True
        fig.text(.995, .995, "合成", ha="right", va="top", fontsize=9, color=INK, bbox=dict(boxstyle="square,pad=.25", fc="white", ec=INK, lw=.8))
    return fig


# ── 検査（FIGURE_RULES の ◯ の項目） ───────────────────────────

def _rgb(c):
    from matplotlib.colors import to_rgb
    return to_rgb(c)


def _is_gray(c, tol=.12):
    r, g, b = _rgb(c); _, l, s = colorsys.rgb_to_hls(r, g, b)
    return s < tol or l < .2 or l > .88


def _lum(c):
    r, g, b = _rgb(c); return .2126 * r + .7152 * g + .0722 * b


def _data_lines(ax):
    return [l for l in ax.lines if len(l.get_xdata()) > 2 and l.get_linestyle() not in ("None", "", " ")]


UNIT = re.compile(r"\[.+\]|（.+）|\(.+\)")
PRED = re.compile(r"(る|た|だ|です|ます|ない|れる|する|した)$")


def check(fig, name=""):
    """FIGURE_RULES の自動で見られる項目を確かめ、注意の文の一覧を返す（name があれば「注意:」で出す）。"""
    w = []; fig.canvas.draw(); rend = fig.canvas.get_renderer()
    cap = getattr(fig, "_caption", "")
    if not cap: w.append("T1 図の下に題がありません（caption=）")
    else:
        body = re.sub(r"^図 \S+　", "", cap)
        if re.search(r"[。．.]$", cap): w.append("T2 題の終わりにピリオド・句点があります")
        if PRED.search(body): w.append(f"T2 題は体言止めにする：…{body[-12:]}")
        if len(body) < 8: w.append(f"T4 題が短すぎて他の図と区別できません：{body}")
    any_top = any(getattr(a, "_ytop", None) for a in fig.axes)
    for k, ax in enumerate(fig.axes):
        tag = f"枠 {k + 1}："
        if ax.get_title(): w.append(tag + "T1 図の上に題があります（題は図の下に）")
        if not ax.get_visible() or not ax.axison: continue
        hbar = getattr(ax, "_hbar", False)
        xl, yl = ax.get_xlabel(), ax.get_ylabel() or getattr(ax, "_ytop", "")
        shared_x = any(ax is not a and ax.get_shared_x_axes().joined(ax, a) for a in fig.axes)
        if not hbar:
            if not xl and not shared_x: w.append(tag + "A1 横軸のラベルがありません")
            elif xl and not UNIT.search(xl): w.append(tag + f"A1 横軸に単位がありません：{xl}")
            if not yl and not any_top: w.append(tag + "A1 縦軸のラベルがありません")
            elif yl and not UNIT.search(yl): w.append(tag + f"A1 縦軸に単位がありません：{yl}")
        if ax.get_ylabel(): w.append(tag + "A2 縦軸のラベルが横倒しです（ylabel_top で軸の上に横書き）")
        dl = _data_lines(ax)
        if len(dl) > 4: w.append(tag + f"C6 折れ線が {len(dl)} 本あります（4 本まで）")
        cols = {_rgb(l.get_color()) for l in ax.lines if not _is_gray(l.get_color())}
        cols |= {tuple(p.get_facecolor()[:3]) for p in ax.patches if p.get_visible() and not _is_gray(p.get_facecolor()[:3])}
        if len(cols) > 3: w.append(tag + f"C2 色が {len(cols)} 色あります（役目の色 3 つまで。無意味な色を付けない）")
        keys = [(round(_lum(l.get_color()), 1), str(l.get_linestyle()), str(l.get_marker())) for l in dl if l.get_gid() != "aux"]  # 成分など同じ役目の補助線は除く
        if len(set(keys)) < len(keys): w.append(tag + "C5 白黒にすると見分けられない線があります（濃さか線の種類を変える）")
        bars = [p for p in ax.patches if p.__class__.__name__ == "Rectangle" and p.get_gid() != "band" and p.get_height() != 0 and p.get_width() != 0 and p.get_visible()]
        if dl and not bars:
            ys = np.concatenate([np.asarray(l.get_ydata(), float) for l in dl]); lo, hi = ax.get_ylim()
            fr = (np.nanmax(ys) - np.nanmin(ys)) / (hi - lo) if hi > lo else 1
            if fr < .45 or fr > .9: w.append(tag + f"C8 折れ線が縦の範囲の {fr * 100:.0f} % です（約 2/3 に。fit23）")
        if bars and not hbar and ax.get_ylim()[0] != 0: w.append(tag + "A5 棒の縦軸が 0 から始まっていません")
        for t in list(ax.texts) + ax.get_xticklabels() + ax.get_yticklabels():
            if t.get_text() and abs(((t.get_rotation() + 90) % 180) - 90) > 30: w.append(tag + f"A3 {t.get_rotation():.0f} 度傾いた文字：{t.get_text()[:10]}"); break
        for t in ax.get_xticklabels() + ax.get_yticklabels():
            if t.get_fontweight() in ("bold", 700, "heavy"): w.append(tag + "A4 目盛りの数字が太字です"); break
        for t in ax.texts:
            if t.get_text() and not _is_gray(t.get_color()): w.append(tag + f"C1 色の文字：{t.get_text()[:10]}"); break
        lg = ax.get_legend()
        if lg:
            bb = lg.get_window_extent(rend); ab = ax.get_window_extent(rend)
            if bb.y0 < ab.y1 - 2: w.append(tag + "A6 凡例がグラフの中にあります（legend_top で上に）")
            if any("：" in t.get_text() for t in lg.get_texts()): w.append(tag + "A7 凡例に「：」があります")
    if PROFILE["name"] == "paper":   # 論文投稿用（FIGURE_RULES §10）
        from matplotlib.text import Text
        fw = fig.get_size_inches()[0]
        fw = max(fw, fig.get_tightbbox(rend).width)
        if fw > PROFILE["width"] + .02: w.append(f"P1 図の幅 {fw:.2f} in が誌の段の幅 {PROFILE['width']:.2f} in を超えます")
        small = [t.get_text()[:10] for t in fig.findobj(Text) if t.get_visible() and t.get_text().strip() and t.get_fontsize() < PROFILE["font_min"] - .01]
        if small: w.append(f"P2 {PROFILE['font_min']} pt 未満の字があります：{small[0]}")
    if name:
        for x in w: print(f"注意: {name}：{x}")
    return w


def _legend_up(ax):
    """軸の中にある凡例を、グラフの上（右寄せ）に出す（FIGURE_RULES A6）。左上の縦軸ラベル・枠の名前とは重ねない。"""
    lg = ax.get_legend()
    if not lg or getattr(lg, "_up", False):
        return
    fig = ax.figure; fig.canvas.draw(); rend = fig.canvas.get_renderer()
    bb, ab = lg.get_window_extent(rend), ax.get_window_extent(rend)
    tops = [t.get_window_extent(rend) for t in ax.texts if t.get_text() and getattr(t, "_top", False)]
    left_edge = max([t.x1 for t in tops], default=ab.x0) + 14
    if bb.y0 >= ab.y1 - 2 and (bb.x0 >= left_edge or not any(t.y1 > bb.y0 and t.y0 < bb.y1 for t in tops)):
        lg._up = True; return
    h, l = list(lg.legend_handles), [t.get_text() for t in lg.get_texts()]
    fs = lg.get_texts()[0].get_fontsize() if lg.get_texts() else 10.5
    lg.remove()
    from matplotlib.transforms import ScaledTranslation
    def mk(n, dy):   # dy は軸の上端からの高さ [pt]（軸の高さが変わっても、字との間隔が保たれる）
        tr = ax.transAxes + ScaledTranslation(0, dy / 72, fig.dpi_scale_trans)
        return ax.legend(h, l, loc="lower right", bbox_to_anchor=(1, 1), bbox_transform=tr, ncol=n, fontsize=fs, borderaxespad=0,
                         handlelength=2.2, columnspacing=1.1, frameon=False)
    N = len(h); two = -(-N // 2)
    for n in range(N, two - 1, -1):         # 縦軸ラベル・枠の名前の右に、2 行までで収まる並び
        lg2 = mk(n, 1.5); fig.canvas.draw()
        if lg2.get_window_extent(rend).x0 >= left_edge:
            lg2._up = True; return
    dy2 = (max([t.y1 for t in tops], default=ab.y1) - ab.y1) * 72 / fig.dpi + 4   # 収まらなければ、それらの上の行に横一列で置く
    for n in range(N, 0, -1):
        lg2 = mk(n, dy2); fig.canvas.draw()
        if lg2.get_window_extent(rend).width <= ab.width * 1.02:
            break
    lg2._up = True


def style_pass(fig, target_px=None, min_px=None):
    """共通の見た目に整える（線の太さ・点・格子・字の最小サイズ・凡例を上へ）。save() が毎回呼ぶ。
    本線 2.2〜2.8 pt、基準・補助は 1.4〜1.8 pt。字は書き出し幅 target_px で min_px 以上。"""
    from matplotlib.text import Text
    from matplotlib.image import AxesImage
    if PROFILE["name"] == "paper":
        return _paper_pass(fig)
    target_px = target_px or TARGET_PX; min_px = min_px or MIN_TEXT_PX
    w_in = fig.get_size_inches()[0]; dpi = target_px / w_in; min_pt = min_px * 72 / dpi
    for ax in fig.axes:
        on = ax.axison and ax.get_visible()
        for sp in ax.spines.values():
            sp.set_linewidth(LW_AXIS)
        for l in ax.lines:
            n = len(l.get_xdata()); ls = l.get_linestyle(); dashed = ls not in ("-", "solid")
            if l.get_marker() not in (None, "None", "", " ") and n <= 60:   # 点が多い線では大きくしない（塊になる）
                l.set_markersize(max(l.get_markersize(), 6.5)); l.set_markeredgewidth(max(l.get_markeredgewidth(), 1.5))
            if ls in ("None", "", " "):
                continue
            if not on:
                l.set_linewidth(max(l.get_linewidth(), 1.5)); continue
            if l.get_gid() == "aux" or dashed or n <= 2:
                l.set_linewidth(1.2 if l.get_linewidth() < 1.0 else min(max(l.get_linewidth(), 1.6), 2.0)) if l.get_gid() != "aux" else l.set_linewidth(1.5)
            else:
                base = 2.8 if _rgb(l.get_color()) == _rgb(INK) else 2.4
                if n > 400: base = 2.2
                l.set_linewidth(min(2.8, max(l.get_linewidth(), base)))
                if n > 3000 and np.any(np.diff(np.asarray(l.get_xdata(), float)) < 0):   # 軌道（横方向が戻る）のように点が多く重なる線は、塊にならないよう細くする（例外）
                    l.set_linewidth(1.1)
        if on and not getattr(ax, "_hbar", False) and not getattr(ax, "_nogrid", False) and not any(isinstance(c, AxesImage) for c in ax.get_children()):
            ax.grid(True, color=GRID, lw=.8); ax.set_axisbelow(True)
        else:
            ax.grid(False)
        ax.tick_params(width=LW_AXIS)
    for ax in fig.axes:
        ax.tick_params(axis="both", labelsize=max(ax.xaxis.get_ticklabels()[0].get_fontsize() if ax.xaxis.get_ticklabels() else 0, min_pt))
    for t in fig.findobj(Text):
        if t.get_visible() and t.get_text().strip() and t.get_fontsize() < min_pt:
            t.set_fontsize(min_pt)
    for ax in fig.axes:   # 縦軸ラベルと枠の名前の高さを、いまの字の大きさに合わせる
        yt = getattr(ax, "_ytop_text", None); pl = getattr(ax, "_panel_letter", None); pd = getattr(ax, "_panel_desc", None)
        if pl is not None:
            dy = 5 + (1.45 * yt.get_fontsize() if yt is not None else 0)
            pl.xyann = (0, dy)
            if pd is not None: pd.xyann = (pd.xyann[0], dy)
    for ax in fig.axes:
        _legend_up(ax)
    try:
        fig.tight_layout()
    except Exception:
        pass
    return dpi


def audit(fig, name=""):
    """描いた後の検査の 2 層目（FIGURE_RULES「描いた後の検査」）：scipilot-figure の visual_qa.audit_layout で、
    字の欠け・はみ出し・目盛りの重なりを見る。scipilot-figure/upstream が無ければ何もしない（取得は tools/setup.py --only scipilot-figure）。"""
    import sys
    d = Path(__file__).resolve().parents[3] / "scipilot-figure" / "upstream" / "scripts"
    if not (d / "visual_qa.py").exists():
        return []
    sys.path.insert(0, str(d))
    try:
        import visual_qa
        out = [f"{sev} {msg}" for sev, msg in visual_qa.audit_layout(fig)
               if sev != "OK" and not ("Failed to find font weight" in msg and "missing from" not in msg)]   # 太さの置き換えは字の欠けではない
    except Exception as e:   # 検査が動かないときは止めずに知らせる
        out = [f"検査を回せませんでした：{e}"]
    finally:
        sys.path.remove(str(d))
    if name:
        for x in out: print(f"注意: {name}：版面 {x}")
    return out


def _paper_pass(fig):
    """論文投稿用（FIGURE_RULES §10）：誌の段の幅に縮め、字を誌の範囲（最小〜既定）に収め、線を細くする。戻り値は書き出しの dpi。"""
    from matplotlib.text import Text
    w0, h0 = fig.get_size_inches(); W = PROFILE["width"]
    if w0 > W:
        fig.set_size_inches(W, h0 * W / w0)
    lo, hi = PROFILE["font_min"], PROFILE["font"] + 1   # 枠の名前（A・B）だけ 1 pt 大きくてよい
    for t in fig.findobj(Text):
        if t.get_visible() and t.get_text().strip():
            t.set_fontsize(min(hi, max(lo, t.get_fontsize() * .7)))
    for ax in fig.axes:   # 枠の中の統計の文（_stat）は最小の字に（狭い段で目盛りに重ねない）
        for t in ax.texts:
            if t.get_bbox_patch() is not None and t.get_zorder() == 5:
                t.set_fontsize(lo)
    for ax in fig.axes:
        ax.tick_params(labelsize=max(lo, PROFILE["font"] - 1), width=.6, length=3)
        for sp in ax.spines.values():
            sp.set_linewidth(.6)
        for l in ax.lines:
            if l.get_linestyle() in ("None", "", " "):
                l.set_markersize(min(l.get_markersize(), 3.5)); l.set_markeredgewidth(min(l.get_markeredgewidth(), .8)); continue
            ref = len(l.get_xdata()) <= 2   # 0 の線・平均の線などの基準線
            main = _rgb(l.get_color()) == _rgb(INK) and l.get_linestyle() in ("-", "solid") and not ref
            l.set_linewidth(1.5 if main else (.8 if ref or l.get_gid() == "aux" or l.get_linestyle() not in ("-", "solid") else 1.2))
            l.set_markersize(min(l.get_markersize(), 3.5))
        if ax.get_xgridlines() and ax.xaxis._major_tick_kw.get("gridOn", False):
            ax.grid(True, color=GRID, lw=.4)
    for ax in fig.axes:   # 縦軸ラベルと枠の名前の高さを、縮めた字に合わせる
        yt = getattr(ax, "_ytop_text", None); pl = getattr(ax, "_panel_letter", None); pd = getattr(ax, "_panel_desc", None)
        if yt is not None: yt.xyann = (0, 3)
        if pl is not None:
            dy = 3 + (1.45 * yt.get_fontsize() if yt is not None else 0); pl.xyann = (0, dy)
            if pd is not None: pd.xyann = (pl.get_fontsize() * 1.6 if pl.get_text() else 0, dy)
    for ax in fig.axes:   # 凡例の線も細く
        lg = ax.get_legend()
        if lg:
            for h in lg.legend_handles:
                if hasattr(h, "set_linewidth") and h.get_linewidth() > 1.5: h.set_linewidth(1.5)
    for t in fig.texts:   # 「合成」の札は右下へ（狭い段で凡例と重ねない）
        if t.get_text() == "合成":
            t.set_position((.995, .005)); t.set_va("bottom")
    for ax in fig.axes:
        _legend_up(ax)
    for _ in range(6):   # 軸の外の字（縦軸ラベル・凡例）も含めた幅を、段の幅に収める
        try:
            fig.tight_layout(pad=.3)
        except Exception:
            pass
        fig.canvas.draw(); bw = fig.get_tightbbox(fig.canvas.get_renderer()).width
        if bw <= W - .08:
            break
        w, h = fig.get_size_inches(); fig.set_size_inches(w - (bw - W) - .1, h)
    return PROFILE["dpi"]


# ── 操作版（rich-defaults.md：データの図は操作できる版も作る） ─────────────
# 各 fig_* は、描いたデータを fig._vo_spec に残す（kit/mathplot.js の chartFromSpec が読む形）。save(interactive=True) が
# <stem>.json と <stem>.html（kit/dataplots/interactive.html に mathplot.js を埋め込んだ 1 本の HTML）を書く。
_ROLE = {"main": "true", "main2": "aux", "est": "est", "base": "ref", "aux": "aux"}
MAX_PTS = 1500                         # 操作版に書く 1 系列の点の上限（多ければ間引く）


def _pts(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float); k = max(1, int(math.ceil(len(x) / MAX_PTS)))
    return [[round(float(a), 6), round(float(b), 6)] for a, b in zip(x[::k], y[::k]) if np.isfinite(a) and np.isfinite(b)]


def _axis(label):
    """「量 [単位]」を {label, unit} に分ける（「[mmHg]」だけなら量は空）。"""
    m = re.match(r"^\s*(.*?)\s*\[(.+?)\]\s*$", label or "")
    return {"label": m.group(1), "unit": m.group(2)} if m else {"label": label or "", "unit": ""}


def _spec(fig, spec):
    fig._vo_spec = spec
    return fig


def interactive_spec(fig):
    """fig_* が残した操作版の定義（無ければ None）。"""
    return getattr(fig, "_vo_spec", None)


def write_interactive(spec, stem: str | Path, title=""):
    """操作版の定義を <stem>.json と <stem>.html に書く。HTML は mathplot.js を埋め込んだ 1 本（外の読み込みなし）。"""
    import json
    stem = Path(stem); here = Path(__file__).resolve().parent
    js = (here.parent / "mathplot.js").read_text(encoding="utf-8")
    tpl = (here / "interactive.html").read_text(encoding="utf-8")
    data = json.dumps(spec, ensure_ascii=False)
    stem.with_suffix(".json").write_text(data, encoding="utf-8")
    html = tpl.replace("__TITLE__", (title or spec.get("title") or stem.name).replace("<", "&lt;")).replace("__SPEC__", data.replace("</", "<\\/")).replace("__MATHPLOT__", js)
    stem.with_suffix(".html").write_text(html, encoding="utf-8")
    return stem.with_suffix(".html")


def save(fig, stem: str | Path, dpi: int | None = None, strict=True, interactive=None):
    """style_pass で共通の見た目に整え、check(fig) で注意を出してから、SVG（文字は文字のまま）と PNG（幅 TARGET_PX 前後）を書く。
    dpi を渡すと書き出しの解像度を決める（既定は幅 TARGET_PX になる値）。
    interactive は既定で screen なら True：fig_* が残した定義から操作版 <stem>.html・<stem>.json も書く（rich-defaults.md）。
    paper（論文投稿用）では既定で書かず、PDF（書体の埋め込み）も書く。
    戻り値は SVG と PNG のパス（操作版は stem.with_suffix(".html")、PDF は stem.with_suffix(".pdf")）。"""
    paper = PROFILE["name"] == "paper"
    if interactive is None:
        interactive = not paper
    stem = Path(stem); stem.parent.mkdir(parents=True, exist_ok=True)
    spec = interactive_spec(fig)
    if interactive and spec:
        if getattr(fig, "_vo_synthetic", False):
            spec = {**spec, "note": "合成データ（形の説明用。数値の主張には使わない）" + ("　" + spec["note"] if spec.get("note") else "")}
        write_interactive(spec, stem)
    auto = style_pass(fig)
    if strict:
        check(fig, stem.name); audit(fig, stem.name)
    pad = {"pad_inches": .02} if paper else {}   # 論文用は段の幅を超えないよう余白を詰める
    fig.savefig(stem.with_suffix(".svg"), bbox_inches="tight", facecolor="white", **pad)
    fig.savefig(stem.with_suffix(".png"), dpi=dpi or auto, bbox_inches="tight", facecolor="white", pil_kwargs={"optimize": True}, **pad)
    if paper:
        fig.savefig(stem.with_suffix(".pdf"), bbox_inches="tight", facecolor="white", **pad)
    _plt().close(fig)
    return stem.with_suffix(".svg"), stem.with_suffix(".png")


def source_band(src: str, n: str | int | None = None, cond: str | None = None, *, synthetic=False, sim=False) -> str:
    """出典の帯の文（slide-patterns の `<!-- source: 出典 ／ n ／ 条件 -->` の中身）。"""
    parts = [src]
    if n is not None:
        parts.append(n if isinstance(n, str) else f"n = {n:,}")
    if cond:
        parts.append(cond)
    if synthetic:
        parts.append("合成データ（形の説明用。数値の主張には使わない）")
    elif sim:
        parts.append("シミュレーションの値")
    return " ／ ".join(parts)


# ── 選び方 ──────────────────────────────────────────────

def pick_cases(metric: dict, q=(5, 50, 95), labels=("良い例", "中央", "悪い例")):
    """人（記録）ごとの誤差の指標 {id: 値} から、各パーセンタイルに最も近い人を選ぶ。
    戻り値は [{"id", "value", "q", "label", "title"}]。title は枠の名前にそのまま使う（選び方が図に残る）。"""
    ids = list(metric); v = np.array([metric[i] for i in ids], float)
    out = []
    for qq, lab in zip(q, labels):
        target = np.percentile(v, qq); k = int(np.argmin(np.abs(v - target)))
        out.append({"id": ids[k], "value": float(v[k]), "q": qq, "label": lab,
                    "title": f"{lab}（{qq} パーセンタイル）{ids[k]}"})
    return out


def beat_feet(t, y, hr_max=180, smooth_s=0.04):
    """脈波の拍の立ち上がり（足）の時刻を、1 階微分の山の直前の極小で探す。戻り値は足の添字の配列。"""
    from scipy.signal import find_peaks
    t = np.asarray(t, float); y = np.asarray(y, float); fs = 1 / np.median(np.diff(t))
    w = max(1, int(smooth_s * fs)); ys = np.convolve(y, np.ones(w) / w, mode="same")
    d = np.gradient(ys)
    pk, _ = find_peaks(d, distance=int(fs * 60 / hr_max), height=np.percentile(d, 90) * .5)
    feet = []
    for p in pk:
        a = max(0, p - int(.25 * fs)); feet.append(a + int(np.argmin(ys[a:p + 1])))
    return np.array(sorted(set(feet)), int)


# ── 図 ────────────────────────────────────────────────

def _bands(ax, bands, y=1.0, va="bottom"):
    for (a, b, lab) in bands:
        ax.axvspan(a, b, color=BAND, lw=0, zorder=0, gid="band")
        if lab:
            ax.text((a + b) / 2, y, lab, transform=ax.get_xaxis_transform(), ha="center", va=va, fontsize=8.5, color=MUTE)


def _style(v):
    if isinstance(v, str) and v in STYLE: return STYLE[v]
    return dict(color=v, ls="-", lw=LW_DATA)


def fig_raw(t, y, *, marks=None, caption="", no=None, title="", ylabel="", xlabel="時間 [s]", mark_label="拍の立ち上がり",
            synthetic=False, size=(7.2, 2.6)):
    """① 1 例の生の信号。marks は印を付ける点の添字（拍の足など。凡例は図の上）。"""
    plt = _plt(); fig, ax = plt.subplots(figsize=size)
    t = np.asarray(t); y = np.asarray(y)
    ax.plot(t, y, color=INK, lw=LW_DATA)
    if marks is not None and len(marks):
        ax.plot(t[marks], y[marks], "o", ms=4.5, mfc="white", mec=INK, mew=1.2, ls="None", label=mark_label)
        legend_top(ax)
    ax.set(xlabel=xlabel, xlim=(t[0], t[-1])); ylabel_top(ax, ylabel); fit23(ax, y)
    _spec(fig, {"kind": "line", "title": caption or title, "x": _axis(xlabel), "y": _axis(ylabel), "series": [{"name": "信号", "role": "true", "data": _pts(t, y)}]})
    return finish(fig, caption or title, no, synthetic)


def fig_course(series: dict, *, bands=(), points=None, caption="", no=None, title="", ylabel="[mmHg]", xlabel="時間 [s]", synthetic=False, size=(7.2, 3.0)):
    """② 1 例の時系列。series は {名前: (t, y, 役目)}（役目は main・main2・est・base・aux）。名前は線の右に直接書く。
    bands は [(t0, t1, 名前)]。points は {名前: (t, y)}（カフの測定値など。凡例は図の上）。"""
    plt = _plt(); fig, ax = plt.subplots(figsize=size)
    _bands(ax, bands)
    tmax = 0; ys = []
    for name, (tt, yy, st) in series.items():
        s = _style(st); tt = np.asarray(tt); yy = np.asarray(yy, float); ys.append(yy)
        ax.plot(tt, yy, color=s["color"], ls=s["ls"], lw=s["lw"])
        ax.text(tt[-1], yy[-1], " " + name, color=INK, va="center", fontsize=9.5)
        tmax = max(tmax, tt[-1])
    for name, (tt, yy) in (points or {}).items():
        ax.plot(tt, yy, "D", ms=5, mfc="white", mec=INK, mew=1.2, label=name, ls="None")
    if points:
        ax.legend(loc="lower right", bbox_to_anchor=(1, 1.1), fontsize=9, borderaxespad=0)
    ax.set(xlabel=xlabel, xlim=(0, tmax * 1.07)); ylabel_top(ax, ylabel); fit23(ax, np.concatenate(ys))
    _spec(fig, {"kind": "line", "title": caption or title, "x": _axis(xlabel), "y": _axis(ylabel), "band": [[a, b, lab] for a, b, lab in bands],
                "series": [{"name": nm, "role": _ROLE.get(st, "aux") if isinstance(st, str) else "aux", "data": _pts(tt, yy)} for nm, (tt, yy, st) in series.items()]})
    return finish(fig, caption or title, no, synthetic)


def _gsum(t, *p):
    y = np.zeros_like(t, float)
    for k in range(0, len(p), 3):
        a, m, s = p[k:k + 3]; y += a * np.exp(-((t - m) ** 2) / (2 * s * s))
    return y


def fit_beat(t, y, n=2):
    """1 拍（t は拍の頭からの秒、y は基線を引いた値）にガウス n 個の和を最小二乗で当てる。戻り値 (params, rmse, r2)。"""
    from scipy.optimize import curve_fit
    t = np.asarray(t, float); y = np.asarray(y, float); T = t[-1]; A = y.max()
    p0 = []
    for k in range(n):
        p0 += [A * (1 if k == 0 else .4), T * (.2 + .25 * k), T * .08]
    lo = [0, 0, T * .01] * n; hi = [A * 2, T, T * .6] * n
    p, _ = curve_fit(_gsum, t, y, p0=p0, bounds=(lo, hi), maxfev=20000)
    r = y - _gsum(t, *p); rmse = float(np.sqrt(np.mean(r ** 2))); r2 = float(1 - np.sum(r ** 2) / np.sum((y - y.mean()) ** 2))
    return p, rmse, r2


def fig_beat_fit(t, y, *, n=2, names=("進む波", "反射波", "切痕の後の波"), caption="", no=None, title="", ylabel="", unit="",
                 xlabel="拍の頭からの時間 [s]", synthetic=False, size=(4.8, 3.0)):
    """③ 1 拍の取り出しと当てはめ。白い点＝実データ、緑の線＝当てはめ、青の破線＝成分。枠の右上に RMSE・R²。"""
    plt = _plt(); fig, ax = plt.subplots(figsize=size)
    t = np.asarray(t, float); y = np.asarray(y, float)
    p, rmse, r2 = fit_beat(t, y, n)
    tt = np.linspace(t[0], t[-1], 400)
    for k in range(n):
        ax.plot(tt, _gsum(tt, *p[3 * k:3 * k + 3]), color=AUX, ls=AUX_LS, lw=LW_AUX, gid="aux")
        m = p[3 * k + 1]; ax.text(m, _gsum(np.array([m]), *p[3 * k:3 * k + 3])[0], " " + names[k], color=MUTE, fontsize=8.5, va="bottom")
    ax.plot(t, y, "o", ms=3, mfc="white", mec=MUTE, mew=.8, ls="None", label="実データ")
    ax.plot(tt, _gsum(tt, *p), color=FIT, lw=2, label="当てはめ")
    legend_top(ax, ncol=2)
    ax.set(xlabel=xlabel); ylabel_top(ax, ylabel); fit23(ax, y)
    u = f" {unit}" if unit else ""
    _stat(ax, f"ガウス {n} 個の和（最小二乗）\nRMSE {rmse:.2f}{u}・R² {r2:.3f}")
    return finish(fig, caption or title, no, synthetic), {"params": p.tolist(), "rmse": rmse, "r2": r2}


def fig_overlay(t, true, est, *, base=None, stats=True, caption="", no=None, title="", ylabel="[mmHg]", xlabel="時間 [s]", unit="mmHg",
                labels=("真値", "推定", "基準線"), styles=("main", "est", "base"), synthetic=False, size=(7.2, 2.8)):
    """④ 推定した波形（または時系列）と真値の重ね。枠の左上に MAE と ME（stats=True のとき）。"""
    plt = _plt(); fig, ax = plt.subplots(figsize=size)
    t = np.asarray(t); true = np.asarray(true, float); est = np.asarray(est, float)
    for yy, lab, st in zip((true, est, base), labels, styles):
        if yy is None: continue
        s = _style(st); ax.plot(t, yy, color=s["color"], ls=s["ls"], lw=s["lw"], label=lab)
    legend_top(ax)
    if stats:
        e = est - true; _stat(ax, f"MAE {fmt(np.mean(np.abs(e)))} {unit}・ME {fmt(np.mean(e), sign=True)} {unit}", "tl")
    ax.set(xlabel=xlabel, xlim=(t[0], t[-1])); ylabel_top(ax, ylabel)
    fit23(ax, np.concatenate([true, est] + ([np.asarray(base, float)] if base is not None else [])))
    _spec(fig, {"kind": "line", "title": caption or title, "x": _axis(xlabel), "y": {**_axis(ylabel), "unit": _axis(ylabel)["unit"] or unit},
                "series": [{"name": lab, "role": _ROLE.get(st, "aux"), "data": _pts(t, yy)} for yy, lab, st in zip((true, est, base), labels, styles) if yy is not None]})
    return finish(fig, caption or title, no, synthetic)


def fig_cases(cases: list, *, est_label="推定", bands=(), caption="", no=None, ylabel="[mmHg]", xlabel="時間 [s]", unit="mmHg",
              synthetic=False, width=7.2, row_h=1.9, share_y=False):
    """⑤ 良い・中央・悪いの縦の並び（枠は A・B・C）。cases は [{"title", "t", "true", "est", "base"(任意)}]。各枠に MAE・ME。
    目盛りは既定で枠ごと（水準が人で違うため）。比べたい幅をそろえるときは share_y=True。凡例は図の上に 1 つ。"""
    plt = _plt(); fig, axs = plt.subplots(len(cases), 1, figsize=(width, row_h * len(cases) + .6), sharex=True, sharey=share_y)
    axs = np.atleast_1d(axs)
    for k, (ax, c) in enumerate(zip(axs, cases)):
        _bands(ax, bands, y=.97, va="top")
        t = np.asarray(c["t"]); tr = np.asarray(c["true"], float); es = np.asarray(c["est"], float)
        ax.plot(t, tr, label="真値", color=INK, ls="-", lw=LW_DATA)
        ax.plot(t, es, label=est_label, color=EST, ls=EST_LS, lw=LW_DATA)
        ys = [tr, es]
        if c.get("base") is not None:
            b = np.asarray(c["base"], float); ys.append(b)
            ax.plot(t, b, label=c.get("base_label", "基準線"), color=BASE, ls=BASE_LS, lw=1.3)
        e = es - tr
        ax._ytop = ylabel  # 縦軸のラベルは図の左上に 1 つ（下で置く）
        ax._ytop = None; panel_label(ax, "ABCDEFG"[k], c["title"]); ax._ytop = ylabel
        ax.text(1, 1.03, f"MAE {fmt(np.mean(np.abs(e)))} {unit}・ME {fmt(np.mean(e), sign=True)} {unit}", transform=ax.transAxes,
                ha="right", va="bottom", fontsize=9, color=MUTE)
        fit23(ax, np.concatenate(ys))
    h, l = axs[0].get_legend_handles_labels()
    w0, h0 = fig.get_size_inches()
    fig = finish(fig, caption, no, synthetic)
    H = fig.get_size_inches()[1]
    fig.subplots_adjust(top=1 - .62 / H, hspace=.62)
    fig.legend(h, l, loc="upper right", bbox_to_anchor=(.99, 1.0), ncol=len(h), fontsize=9, handlelength=2.6, frameon=False)
    fig.text(axs[0].get_position().x0, 1 - .1 / H, ylabel, ha="left", va="top", fontsize=9.5, color=INK)
    axs[-1].set_xlabel(xlabel)
    _spec(fig, {"kind": "multi", "group": "cases", "title": caption, "charts": [
        {"kind": "line", "title": f"{'ABCDEFG'[k]}　{c['title']}", "height": 170, "x": _axis(xlabel), "y": {**_axis(ylabel), "unit": _axis(ylabel)["unit"] or unit},
         "band": [[a, b, lab] for a, b, lab in bands],
         "series": [{"name": "真値", "role": "true", "data": _pts(c["t"], c["true"])}, {"name": est_label, "role": "est", "data": _pts(c["t"], c["est"])}]
                   + ([{"name": c.get("base_label", "基準線"), "role": "ref", "data": _pts(c["t"], c["base"])}] if c.get("base") is not None else [])}
        for k, c in enumerate(cases)]})
    return fig


def error_stats(err):
    err = np.asarray(err, float); n = len(err); me = float(err.mean()); sd = float(err.std(ddof=1))
    lo, hi = me - 1.96 * sd, me + 1.96 * sd
    return {"n": n, "ME": me, "SD": sd, "MAE": float(np.mean(np.abs(err))), "LoA": (lo, hi), "outside": int(np.sum((err < lo) | (err > hi)))}


def fig_error_dist(err, mean_ref=None, *, unit="mmHg", what="推定 − 真値", caption="", no=None, title="", bins=None, count_label="窓の数 [個]",
                   synthetic=False, size=(7.2, 3.0)):
    """⑥ 誤差の分布。A にヒストグラム、mean_ref（真値と推定の平均）があれば B に Bland–Altman。数値は error_stats と同じ計算。"""
    plt = _plt(); st = error_stats(err); err = np.asarray(err, float)
    two = mean_ref is not None
    fig, axs = plt.subplots(1, 2 if two else 1, figsize=size if two else (size[0] / 2 + .6, size[1]))
    axs = np.atleast_1d(axs)
    ax = axs[0]
    if bins is None:
        w = max(.5, round(st["SD"] / 2 * 2) / 2); lo = math.floor(err.min() / w) * w; bins = np.arange(lo, err.max() + w, w)
    ax.hist(err, bins=bins, color=HIST, alpha=.8, ec="white", lw=.5)
    ax.axvline(0, color=MUTE, lw=LW_ZERO)
    for x, ls in ((st["ME"], "-"), (st["LoA"][0], "--"), (st["LoA"][1], "--")):
        ax.axvline(x, color=EST if ls == "--" else INK, ls=ls, lw=1.2)
    ax.set(xlabel=f"誤差（{what}） [{unit}]"); ax.set_ylim(0, ax.get_ylim()[1] * 1.25); ylabel_top(ax, count_label)
    if two: panel_label(ax, "A", "ヒストグラム")
    _stat(ax, f"n {st['n']:,}・ME {fmt(st['ME'], 2, True)}・SD {fmt(st['SD'], 2)} {unit}")
    if two:
        ax = axs[1]; m = np.asarray(mean_ref, float)
        ax.plot(m, err, "o", ms=2.2, color=AUX, alpha=.45, mec="none", ls="None")
        ax.axhline(0, color=MUTE, lw=LW_ZERO)
        ax.axhline(st["ME"], color=INK, lw=1.2); [ax.axhline(v, color=EST, ls="--", lw=1.2) for v in st["LoA"]]
        x1 = ax.get_xlim()[1]
        ax.text(x1, st["ME"], " ME", va="center", fontsize=8.5, color=INK)
        ax.text(x1, st["LoA"][1], " +1.96 SD", va="center", fontsize=8.5, color=INK)
        ax.text(x1, st["LoA"][0], " −1.96 SD", va="center", fontsize=8.5, color=INK)
        ax.set(xlabel=f"真値と推定の平均 [{unit}]"); ylabel_top(ax, f"差（{what}） [{unit}]")
        panel_label(ax, "B", "Bland–Altman")
        _stat(ax, f"±1.96 SD の外 {st['outside']:,} 件（{fmt(st['outside'] / st['n'] * 100)} %）")
    k = max(1, int(math.ceil(len(err) / MAX_PTS)))
    charts = [{"kind": "hist", "title": "A　ヒストグラム" if two else (caption or title), "x": {"label": f"誤差（{what}）", "unit": unit, "dec": 1},
               "y": {"label": count_label}, "binWidth": float(bins[1] - bins[0]) if len(bins) > 1 else None,
               "series": [{"name": "誤差", "role": "aux", "values": [round(float(v), 4) for v in err]}], "ref": [{"x": 0, "label": "0"}]}]
    if two:
        m = np.asarray(mean_ref, float)
        charts.append({"kind": "ba", "title": "B　Bland–Altman", "x": {"label": "真値と推定の平均", "unit": unit, "dec": 1}, "y": {"label": f"差（{what}）", "unit": unit, "dec": 1},
                       "series": [{"name": "窓", "role": "aux", "data": [[round(float(a - d / 2), 4), round(float(a + d / 2), 4)] for a, d in zip(m[::k], err[::k])]}]})
    _spec(fig, {"kind": "multi", "title": caption or title, "charts": charts, "note": f"n {st['n']:,}・ME {fmt(st['ME'], 2, True)}・SD {fmt(st['SD'], 2)} {unit}（静止版と同じ計算）"})
    return finish(fig, caption or title, no, synthetic), st


def fig_metric_dist(panels: list, *, marks=None, caption="", no=None, title="", count_label="人数 [人]", synthetic=False, size=(7.2, 3.0)):
    """⑥ の別形：人ごとの指標（MAE・ME など）の分布（枠は A・B）。panels は [{"values", "xlabel", "title"(任意)}]。
    marks は [{"label", "values": [panel ごとの値]}]。⑤ で選んだ人の位置を黒の縦線（実線・破線・点線）で示す。"""
    plt = _plt(); fig, axs = plt.subplots(1, len(panels), figsize=size); axs = np.atleast_1d(axs)
    for i, (ax, p) in enumerate(zip(axs, panels)):
        v = np.asarray(p["values"], float)
        ax.hist(v, bins=p.get("bins", 30), color=HIST, alpha=.75, ec="white", lw=.5)
        if np.nanmin(v) < 0 < np.nanmax(v): ax.axvline(0, color=MUTE, lw=LW_ZERO)
        ax.set(xlabel=p["xlabel"]); ax.set_ylim(0, ax.get_ylim()[1] * 1.35); ylabel_top(ax, count_label)  # 上に統計と印の名前の余白
        panel_label(ax, "ABCDEFG"[i] if len(panels) > 1 else "", p.get("title", ""))
        _stat(ax, f"n {len(v):,}・中央値 {fmt(np.median(v), 2)}・平均 {fmt(v.mean(), 2)}")
        for j, m in enumerate(marks or []):
            x = m["values"][i]
            ax.axvline(x, color=INK, lw=1.2, ls=("-", "--", ":")[j % 3])
            ax.text(x, .8 - .11 * j, " " + m["label"], transform=ax.get_xaxis_transform(), fontsize=8, color=INK, va="top", ha="left",
                    bbox=dict(boxstyle="square,pad=0.15", fc="white", ec="none", alpha=.85))
    _spec(fig, {"kind": "multi", "title": caption or title, "charts": [
        {"kind": "hist", "title": f"{'ABCDEFG'[i] if len(panels) > 1 else ''}　{p.get('title', '')}".strip(), "x": {**_axis(p["xlabel"]), "dec": 2}, "y": {"label": count_label},
         "bins": p.get("bins", 30) if isinstance(p.get("bins", 30), int) else 30, "series": [{"name": p.get("title", "値"), "role": "aux", "values": [round(float(v), 4) for v in np.asarray(p["values"], float) if np.isfinite(v)]}],
         "ref": [{"x": m["values"][i], "label": m["label"]} for m in (marks or [])]} for i, p in enumerate(panels)]})
    return finish(fig, caption or title, no, synthetic)


def fig_hbar(labels, values, *, unit="", caption="", no=None, order="desc", other="その他", nd=1, synthetic=False, width=6.4, row_h=.42):
    """横棒（FIGURE_RULES B3）。項目名が長い比較に。大きさ順（「その他」は最後）、目盛り線なし、値を棒の右に書く。
    order="time" なら渡した順（古い順）を下から上に積む。"""
    plt = _plt(); L = list(labels); V = list(map(float, values))
    if order == "desc":
        idx = sorted(range(len(L)), key=lambda i: (L[i] == other, -V[i])); L = [L[i] for i in idx][::-1]; V = [V[i] for i in idx][::-1]
    fig, ax = plt.subplots(figsize=(width, row_h * len(L) + .6)); ax._hbar = True
    y = np.arange(len(L)); ax.barh(y, V, height=bar_width(), color=HIST, alpha=.8, ec="none")
    for yy, v in zip(y, V):
        ax.text(v, yy, f" {fmt(v, nd)}{(' ' + unit) if unit else ''}", va="center", fontsize=9, color=INK)
    ax.set_yticks(y, L); ax.set_xticks([]); ax.spines["bottom"].set_visible(False); ax.set_xlim(0, max(V) * 1.2)
    ax.tick_params(axis="y", length=0)
    _spec(fig, {"kind": "barh", "title": caption, "x": {"label": "値", "unit": unit, "dec": nd}, "items": [{"name": l, "value": v, "role": "aux"} for l, v in zip(L[::-1], V[::-1])]})
    return finish(fig, caption, no, synthetic)
