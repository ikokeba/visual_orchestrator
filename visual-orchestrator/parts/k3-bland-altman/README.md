# 論文 k3 Bland–Altman：相関と一致の 2 例・散布図と差・ヒストグラムと BA 図

- 部品の名前：`k3-bland-altman`
- 種類：図
- 分野：1. 論文解説

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 8（散布図と人ごとの差、#k3 の figure 2） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 9（差のヒストグラムと Bland–Altman 図、#k3 の figure 3） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 画像 ed978ebe（図 7：一致の線に沿う点と比例してずれる点の 2 例） | good |

## 生成元

`/mnt/project-files/famous-papers/bio/make_figs.py` の `k3_figs`（論文の表 1、17 人を再計算）。ページ：`report/bio/section.html` の `<article id="k3">`

## このフォルダのファイル

- `article_k3.html`
- `figs_k3.py`
- `slides_k3.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

k1 と同じ

## ベースにして変えてよい所

データ（2 列の測定値）、軸の名前、一致の限界の線

## 印が付いた所（ここを崩さない）

図 7 の 2 例の並べ方、図 8・9 の実データの再計算
