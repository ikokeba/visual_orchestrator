# 論文 k1 Pan–Tompkins：式と記号・各段の波形・動く部品

- 部品の名前：`k1-pan-tompkins`
- 種類：図＋式＋動く部品
- 分野：1. 論文解説

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | k1 の式（#k1 の div.eq） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | k1 の記号の説明（dl の dd） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 2（各段の波形、k1_fb） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 動く部品（#k1-sim） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 5 枚目全体（図 2＋横に一言の読み取り） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 6 枚目全体（図 3＋番号の丸＋読み取り 3） | good |

## 生成元

図：`/mnt/project-files/famous-papers/bio/make_figs.py` の `k1_figs`（ECGSYN・雑音・`pan_tompkins`・`score`）。ページ：`report/bio/section.html` の `<article id="k1">` と `<script>`。式は TeX → `report/tex2mathml.js` で MathML。スライド：`slides-v4.md`（kit/slides の `evidence`）

## このフォルダのファイル

- `article_k1.html`
- `figs_k1.py`
- `sim_bio.js`
- `slides_k1.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 make_figs.py <出力>` → `node report/tex2mathml.js section.html out.html` → `python3 report/build.py`。スライドは `python3 kit/slides/make.py slides.md --out deck.html`

## ベースにして変えてよい所

雑音の強さ k の範囲、乱数の種、波形の長さ、読み取りの文。式は TeX のまま直す（`\( … \)`・`\[ … \]`）

## 印が付いた所（ここを崩さない）

式＋記号の表（dl.sym）＋各段の波形の図＋つまみの下に「何を見るか」の 1 行、の組
