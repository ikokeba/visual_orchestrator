# 論文 k8 Kalman：概念図・分布の図・比較の図・動く部品（k8 全体）

- 部品の名前：`k8-kalman`
- 種類：図＋動く部品
- 分野：1. 論文解説

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 22（考え方の概念図） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 23（予測で広がり観測で縮む分布） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | k8 全体（動く部品 #k8-sim＋図 24＋結果の数値の範囲） | good |

## 生成元

`/mnt/project-files/famous-papers/robot/make_figs.py`（`kf_sim`・`k8_fa`・`k8_fb`・`k8_fc`）。ページ：`report/robot/section.html` の `<article id="k8">` と `<script>`

## このフォルダのファイル

- `article_k8.html`
- `figs_k8.py`
- `sim_robot.js`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

k1 と同じ

## ベースにして変えてよい所

過程雑音 q・観測雑音 σ_r のつまみの範囲、表示区間、種

## 印が付いた所（ここを崩さない）

つまみ → 図 24 → 結果の数値（RMSE の比較）の順の 1 ブロック

## 注意

k8 の入口の 3D（道路・車・衛星）は ka のコメント「3D の一枚絵ではなく、この 3D とこれが数式とどうつながるのかを一枚にまとめてほしい」（AVOID.md）。入口は直した版（3D の場面と式を引き出し線で 1 枚に）の部品 `k8-kalman-entry` を使う。
