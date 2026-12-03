# 論文 k2 PTT：時間の区切りの図と PAT＝PEP＋PTT の式

- 部品の名前：`k2-ptt`
- 種類：図＋式
- 分野：1. 論文解説

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 図 4（心電図と脈波で測る時間の区切り、#k2 の figure 1） | good |
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | k2 の式（#k2 の div.eq：PAT＝PEP＋PTT、Moens–Korteweg） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 画像 edfada94（図 4：R 波・弁・脈の時間） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 文「PAT（脈波到着時間）＝PEP（前駆出期）＋PTT（脈波伝播時間）」 | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 9 枚目全体 | good |

## 生成元

図 4：`/mnt/project-files/famous-papers/bio/make_figs.py` の `k2_figs`（k2_fa）。ページ：`report/bio/section.html` の `<article id="k2">`。スライド：`slides-v4.md` の「心電図から脈までの時間には…」

## このフォルダのファイル

- `article_k2.html`
- `figs_k2.py`
- `slides_k2.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

k1 と同じ

## ベースにして変えてよい所

PEP・PTT の説明用の値（80 ms・150 ms）、波形の模式、読み取りの文

## 印が付いた所（ここを崩さない）

R 波・大動脈弁が開く時刻・脈の立ち上がりを 1 本の時間軸に並べ、PEP・PTT・PAT の区間を示す図と、PAT＝PEP＋PTT の 1 行

## 注意

図は概念図。出典の帯に「データを使わない模式、n = 0」と書く（スライドの元のとおり）。
