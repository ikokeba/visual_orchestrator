# 論文 k6 CNN：全結合と畳み込み・フィルタと特徴マップ・誤り率・動く部品

- 部品の名前：`k6-cnn`
- 種類：図＋動く部品
- 分野：1. 論文解説

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 16（全結合と畳み込みの見方の違い、k6_fa） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 17（第 1 層のフィルタと特徴マップ、k6_fb） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 18（誤り率と訓練の枚数・位置のずれ、k6_fc） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 動く部品（#k6-sim） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 画像 ed8b4172（図 16：全結合と畳み込み） | good |

## 生成元

`/mnt/project-files/famous-papers/ai/make_figs.py`（jax で学習、`sklearn` の `load_digits`）。ページ：`report/ai/section.html` の `<article id="k6">` と `<script>`（学習済みの重みは `ai-data` の JSON、ここには写していない）

## このフォルダのファイル

- `article_k6.html`
- `make_figs_ai.py`
- `sim_ai.js`
- `slides_k6.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

k1 と同じ

## ベースにして変えてよい所

ずらす量のつまみ、使う数字、図の題

## 印が付いた所（ここを崩さない）

A 全結合／B 畳み込み を左右に並べた図 16、学習済みの重みで答えが変わる動く部品

## ほかで使われた場所

- 有名な論文を分野別に読む（スライド）（https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr）：29 枚目（図 16 のスライド）
