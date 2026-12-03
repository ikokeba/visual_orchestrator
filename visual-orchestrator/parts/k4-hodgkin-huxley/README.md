# 論文 k4 Hodgkin–Huxley：ゲート変数の図と動く部品

- 部品の名前：`k4-hodgkin-huxley`
- 種類：図＋動く部品
- 分野：1. 論文解説

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 11（ゲート変数とコンダクタンス、k4_fb） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 動く部品（#k4-sim） | good |

## 生成元

`/mnt/project-files/famous-papers/life/make_figs.py`（`hh_rhs`・`hh_run`・`fig11`）。ページ：`report/life/section.html` の `<article id="k4">` と `<script>` の「===== k4」

## このフォルダのファイル

- `article_k4.html`
- `figs_k4.py`
- `sim_life.js`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

k1 と同じ

## ベースにして変えてよい所

つまみ（最初の脱分極 u0・温度）の範囲、RK4 の刻み、「何を見るか」の文

## 印が付いた所（ここを崩さない）

4 つのグラフ（膜電位・m h n・コンダクタンス・しきい値）を同じ時間軸で並べ、つまみ・読み値・「何を見るか」・シミュレーションの断りを付けた形
