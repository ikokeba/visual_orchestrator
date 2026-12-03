# 論文 k7 注意：スケールド・ドット積注意の計算の図と式

- 部品の名前：`k7-attention`
- 種類：図＋式
- 分野：1. 論文解説

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 20（注意の計算の流れ、#k7 の figure 3） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 注意の式（#k7 の span.mathblock） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 画像 ed56b622（図 20：注意の重み） | good |

## 生成元

`/mnt/project-files/famous-papers/ai/make_figs.py`（`tf_attn`・`mat`。k6-cnn/make_figs_ai.py に同じ物）。ページ：`report/ai/section.html` の `<article id="k7">`

## このフォルダのファイル

- `article_k7.html`
- `slides_k7.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

k1 と同じ

## ベースにして変えてよい所

入力の数字の列、種、行列の色の範囲

## 印が付いた所（ここを崩さない）

Q・K の積 → √d_k で割る → softmax → V の重み付き和を、行列の絵で順に並べた図と、式 1 行

## 注意

k7 の入口の Transformer の nn-arch 3D は ka が「意味不明」（AVOID.md）。入口は直した版（注意の弧＋論文の図 1）の部品 `k7-attention-entry` を使う。
