# 数値の読み取り（大きな数字・左右の数値）

- 部品の名前：`readout-numbers`
- 種類：スライドの型（読み取りの書き方）
- 分野：2. 血圧推定 v5

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | 人ごとの MAE と ME の数値（「2.58 mmHg 人ごとの MAE の中央値」など 3 つ） | good |
| 血圧推定 v5 要約版 | https://claude.ai/artifact/My5gyYUbAUxmYW3Z7gvt7o | カフ 1 回の較正の数値（R1-free r 0.71／R1-cuff r 0.99） | good |
| 見どころの書き方を、ページの役割で変える | https://claude.ai/artifact/W1q497cFAVesdGdYaQaa93 | 数値の読み取り（P4 と P2 の MAE：10.77・10.85・7.51・6.93 mmHg と比較の基準） | good |

## 生成元

visual-orchestrator `kit/slides/patterns.py` の `auto_style`（D 大きな数字：`- 数値 | 単位 | 何の値か`）と型 `pair`（`- 名前 | 値 | @x,y`）。W1 は `/mnt/project-files/design-direction/annot/make_after.py` で組んだ

## このフォルダのファイル

- `slides_v5_numbers.md`
- `make_after.py`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 kit/slides/make.py slides.md --out deck.html`

## ベースにして変えてよい所

数値・単位・何の値か・条件

## 印が付いた所（ここを崩さない）

数値を大きく出し、横に単位、下に何の値かを書く形
