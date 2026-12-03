# 変更前・変更後を左右に並べる

- 部品の名前：`before-after-pair`
- 種類：スライドの型（比べる）
- 分野：2. 血圧推定 v5

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 見どころの書き方を、ページの役割で変える | https://claude.ai/artifact/W1q497cFAVesdGdYaQaa93 | 画像「変更前」（p4eb89c9） | good |
| 見どころの書き方を、ページの役割で変える | https://claude.ai/artifact/W1q497cFAVesdGdYaQaa93 | 画像「変更後」（pb06bbdc） | good |

## 生成元

`/mnt/project-files/design-direction/annot/make_proposal.py`（kit/slides `patterns.py` の `pair` で 2 枚を並べ、出典の帯を付ける）

## このフォルダのファイル

- `make_proposal.py`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 make_proposal.py`（`after.json` と撮った PNG を読む。パスは作業場所に合わせる）

## ベースにして変えてよい所

並べる 2 枚の画像、見出し、出典の帯

## 印が付いた所（ここを崩さない）

同じ大きさの 2 枚を左右に置き、上に「変更前」「変更後」

## ほかで使われた場所

- スライドの配置の型（https://claude.ai/artifact/7FyJyR5YGECDhMRQezKBej）：evidence の前後比較（evidence-readouts）も同じ並べ方
