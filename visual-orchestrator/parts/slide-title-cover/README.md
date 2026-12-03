# スライドの表紙の題

- 部品の名前：`slide-title-cover`
- 種類：スライドの型
- 分野：3. 運転中の意識障害

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 運転中の意識障害 発表スライド | https://claude.ai/artifact/4eq1aobmp4r2brkENQ7Ycp | 表紙の題（e0c87129「運転中の意識障害 解説」） | good |
| 運転中の意識障害 発表スライド | https://claude.ai/artifact/4eq1aobmp4r2brkENQ7Ycp | 副題「倒れ込む前に、体と映像に兆しが出る」（ecc8da16） | **bad** |

## 生成元

visual-orchestrator `kit/slides`（`md2deck.py` の `layout: title`。`# 題`・`kicker:`・`sub:`）。原稿は `/mnt/project-files/syncope-driver/src/slides.md`

## このフォルダのファイル

- `slides_cover.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 kit/slides/make.py slides.md --out deck.html`

## ベースにして変えてよい所

`# 題`、`kicker:`（上の小さな行）

## 印が付いた所（ここを崩さない）

題の 1 行（e0c87129）

## 注意

副題（`sub:`）「倒れ込む前に、体と映像に兆しが出る」は ka が bad。写した原稿にはそのまま残してあるが、使わない（AVOID.md）。
