# 論文の一覧の表（索引表）

- 部品の名前：`papers-index-table`
- 種類：スライドの型・文章の型（表）
- 分野：1. 論文解説

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | 一覧の表（main の最初の table：# 論文 年 内容 動かせる部分） | good |
| 有名な論文を分野別に読む（スライド） | https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr | 2 枚目（14 本の索引表、p-table） | good |

## 生成元

動く論文レポート：`/mnt/project-files/famous-papers/report/build.py`（一覧の表を組む）。スライド：`head.slides.md` の `<!-- pattern: table -->`（kit/slides `patterns.py`）

## このフォルダのファイル

- `head.slides.md`
- `build.py`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

レポート：`python3 build.py`（各分野の `section.html` を集める）。スライド：`python3 kit/slides/make.py slides.md --out deck.html`

## ベースにして変えてよい所

行（分野・年・論文・何をしたか・動かせる部分）、出典の帯

## 印が付いた所（ここを崩さない）

横の罫だけの表。1 行 1 本で、分野・年・論文・内容を並べる
